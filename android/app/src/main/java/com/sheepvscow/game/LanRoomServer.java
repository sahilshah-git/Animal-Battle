package com.sheepvscow.game;

import android.util.Base64;
import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedInputStream;
import java.io.BufferedOutputStream;
import java.io.ByteArrayOutputStream;
import java.io.EOFException;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Enumeration;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Lightweight RFC 6455 WebSocket server embedded in the Android APK
 * so two phones on the same Wi-Fi / hotspot can host and join rooms
 * without needing a PC or internet server.
 */
public class LanRoomServer {
    public static final int DEFAULT_PORT = 8765;
    private static final String ROOM_PATH = "/__sheep_cow_lan_room";
    private static final String CODE_CHARS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
    private static final String WS_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";
    private static final int MAX_PAYLOAD_BYTES = 1024 * 1024;

    private static final Set<String> HOST_RELAY_TYPES = new HashSet<>();
    private static final Set<String> GUEST_RELAY_TYPES = new HashSet<>();

    static {
        Collections.addAll(HOST_RELAY_TYPES, "start-match", "state", "evolution", "match-end");
        Collections.addAll(GUEST_RELAY_TYPES, "deploy", "evolve");
    }

    private final SecureRandom random = new SecureRandom();
    private final Map<String, Room> rooms = new ConcurrentHashMap<>();
    private volatile ServerSocket serverSocket;
    private volatile boolean running = false;
    private ExecutorService executor;
    private int port = DEFAULT_PORT;

    private static class Room {
        final ClientHandler host;
        volatile ClientHandler guest;

        Room(ClientHandler host) {
            this.host = host;
        }
    }

    public synchronized int start(int requestedPort) throws IOException {
        if (running && serverSocket != null && !serverSocket.isClosed()) {
            return serverSocket.getLocalPort();
        }
        int bindPort = requestedPort > 0 ? requestedPort : DEFAULT_PORT;
        try {
            serverSocket = new ServerSocket(bindPort);
        } catch (IOException e) {
            // Fall back to any free ephemeral port if the default port is busy.
            serverSocket = new ServerSocket(0);
        }
        serverSocket.setReuseAddress(true);
        port = serverSocket.getLocalPort();
        running = true;
        executor = Executors.newCachedThreadPool();
        executor.execute(this::acceptLoop);
        return port;
    }

    public synchronized void stop() {
        running = false;
        if (serverSocket != null) {
            try {
                serverSocket.close();
            } catch (IOException ignored) {
            }
            serverSocket = null;
        }
        for (Room room : rooms.values()) {
            room.host.closeQuietly();
            if (room.guest != null) room.guest.closeQuietly();
        }
        rooms.clear();
        if (executor != null) {
            executor.shutdownNow();
            executor = null;
        }
    }

    public int getPort() {
        return port;
    }

    public boolean isRunning() {
        return running && serverSocket != null && !serverSocket.isClosed();
    }

    public List<String> getLocalIps() {
        List<String> preferred = new ArrayList<>();
        List<String> others = new ArrayList<>();
        try {
            Enumeration<NetworkInterface> interfaces = NetworkInterface.getNetworkInterfaces();
            if (interfaces == null) return others;
            while (interfaces.hasMoreElements()) {
                NetworkInterface nif = interfaces.nextElement();
                if (!nif.isUp() || nif.isLoopback() || nif.isVirtual()) continue;
                String name = nif.getName().toLowerCase(Locale.ROOT);
                boolean isWifiOrHotspot = name.startsWith("wlan") || name.startsWith("ap") || name.startsWith("swlan");
                Enumeration<InetAddress> addrs = nif.getInetAddresses();
                while (addrs.hasMoreElements()) {
                    InetAddress addr = addrs.nextElement();
                    if (addr instanceof Inet4Address && !addr.isLoopbackAddress() && !addr.isLinkLocalAddress()) {
                        String host = addr.getHostAddress();
                        if (host != null) {
                            if (isWifiOrHotspot) preferred.add(host);
                            else others.add(host);
                        }
                    }
                }
            }
        } catch (Exception ignored) {
        }
        List<String> result = new ArrayList<>();
        for (String ip : preferred) {
            if (!result.contains(ip)) result.add(ip);
        }
        for (String ip : others) {
            if (!result.contains(ip)) result.add(ip);
        }
        return result;
    }

    private void acceptLoop() {
        while (running) {
            ServerSocket ss = serverSocket;
            if (ss == null || ss.isClosed()) break;
            try {
                Socket socket = ss.accept();
                socket.setTcpNoDelay(true);
                ClientHandler handler = new ClientHandler(socket);
                if (executor != null && !executor.isShutdown()) {
                    executor.execute(handler);
                } else {
                    handler.closeQuietly();
                }
            } catch (IOException e) {
                if (!running) break;
            }
        }
    }

    private String makeCode() {
        String code;
        do {
            StringBuilder sb = new StringBuilder(5);
            for (int i = 0; i < 5; i++) {
                sb.append(CODE_CHARS.charAt(random.nextInt(CODE_CHARS.length())));
            }
            code = sb.toString();
        } while (rooms.containsKey(code));
        return code;
    }

    private class ClientHandler implements Runnable {
        private final Socket socket;
        private final Object writeLock = new Object();
        private InputStream in;
        private OutputStream out;
        private volatile boolean closed = false;
        private volatile String roomCode = null;
        private volatile String roomRole = null;

        ClientHandler(Socket socket) {
            this.socket = socket;
        }

        @Override
        public void run() {
            try {
                in = new BufferedInputStream(socket.getInputStream());
                out = new BufferedOutputStream(socket.getOutputStream());

                if (!performHandshake()) {
                    closeQuietly();
                    return;
                }

                readLoop();
            } catch (Exception ignored) {
            } finally {
                handleDisconnect();
                closeQuietly();
            }
        }

        private boolean performHandshake() throws Exception {
            String requestLine = readAsciiLine();
            if (requestLine == null || requestLine.isEmpty()) return false;

            String[] parts = requestLine.split(" ");
            if (parts.length < 2) return false;
            String rawPath = parts[1];
            int qIdx = rawPath.indexOf('?');
            String path = qIdx >= 0 ? rawPath.substring(0, qIdx) : rawPath;

            String wsKey = null;
            String line;
            while ((line = readAsciiLine()) != null && !line.isEmpty()) {
                int colon = line.indexOf(':');
                if (colon > 0) {
                    String name = line.substring(0, colon).trim().toLowerCase(Locale.ROOT);
                    String value = line.substring(colon + 1).trim();
                    if ("sec-websocket-key".equals(name)) {
                        wsKey = value;
                    }
                }
            }

            if (!ROOM_PATH.equals(path) || wsKey == null || wsKey.isEmpty()) {
                String response = "HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\nConnection: close\r\n\r\n";
                synchronized (writeLock) {
                    out.write(response.getBytes(StandardCharsets.US_ASCII));
                    out.flush();
                }
                return false;
            }

            MessageDigest sha1 = MessageDigest.getInstance("SHA-1");
            byte[] digest = sha1.digest((wsKey + WS_GUID).getBytes(StandardCharsets.US_ASCII));
            String accept = Base64.encodeToString(digest, Base64.NO_WRAP);

            String response = "HTTP/1.1 101 Switching Protocols\r\n"
                    + "Upgrade: websocket\r\n"
                    + "Connection: Upgrade\r\n"
                    + "Sec-WebSocket-Accept: " + accept + "\r\n\r\n";
            synchronized (writeLock) {
                out.write(response.getBytes(StandardCharsets.US_ASCII));
                out.flush();
            }
            return true;
        }

        private String readAsciiLine() throws IOException {
            ByteArrayOutputStream buf = new ByteArrayOutputStream();
            int prev = -1;
            int b;
            while ((b = in.read()) != -1) {
                if (b == '\n') {
                    byte[] bytes = buf.toByteArray();
                    int len = (prev == '\r' && bytes.length > 0) ? bytes.length - 1 : bytes.length;
                    return new String(bytes, 0, len, StandardCharsets.US_ASCII);
                }
                buf.write(b);
                if (buf.size() > 8192) throw new IOException("Header line too long");
                prev = b;
            }
            return null;
        }

        private void readLoop() throws IOException {
            ByteArrayOutputStream messageBuffer = null;
            int messageOpcode = -1;

            while (!closed && running) {
                int b1 = in.read();
                if (b1 == -1) break;
                int b2 = in.read();
                if (b2 == -1) break;

                boolean fin = (b1 & 0x80) != 0;
                int opcode = b1 & 0x0F;
                boolean masked = (b2 & 0x80) != 0;
                long payloadLen = b2 & 0x7F;

                if (payloadLen == 126) {
                    payloadLen = ((long) readByte() << 8) | readByte();
                } else if (payloadLen == 127) {
                    payloadLen = 0;
                    for (int i = 0; i < 8; i++) {
                        payloadLen = (payloadLen << 8) | readByte();
                    }
                }

                if (payloadLen < 0 || payloadLen > MAX_PAYLOAD_BYTES) {
                    break;
                }

                byte[] mask = null;
                if (masked) {
                    mask = readFully(4);
                }

                byte[] payload = readFully((int) payloadLen);
                if (mask != null) {
                    for (int i = 0; i < payload.length; i++) {
                        payload[i] ^= mask[i % 4];
                    }
                }

                if (opcode == 0x8) {
                    // Close frame
                    sendFrame(0x8, new byte[0]);
                    break;
                } else if (opcode == 0x9) {
                    // Ping -> Pong
                    sendFrame(0xA, payload);
                    continue;
                } else if (opcode == 0xA) {
                    // Pong
                    continue;
                }

                if (opcode == 0x1 || opcode == 0x0) {
                    if (opcode == 0x1) {
                        messageOpcode = 0x1;
                        if (fin) {
                            handleTextMessage(new String(payload, StandardCharsets.UTF_8));
                            messageBuffer = null;
                            messageOpcode = -1;
                        } else {
                            messageBuffer = new ByteArrayOutputStream();
                            messageBuffer.write(payload);
                        }
                    } else if (messageOpcode == 0x1 && messageBuffer != null) {
                        if (messageBuffer.size() + payload.length > MAX_PAYLOAD_BYTES) {
                            break;
                        }
                        messageBuffer.write(payload);
                        if (fin) {
                            handleTextMessage(new String(messageBuffer.toByteArray(), StandardCharsets.UTF_8));
                            messageBuffer = null;
                            messageOpcode = -1;
                        }
                    }
                }
            }
        }

        private int readByte() throws IOException {
            int b = in.read();
            if (b == -1) throw new EOFException();
            return b;
        }

        private byte[] readFully(int length) throws IOException {
            byte[] data = new byte[length];
            int offset = 0;
            while (offset < length) {
                int read = in.read(data, offset, length - offset);
                if (read == -1) throw new EOFException();
                offset += read;
            }
            return data;
        }

        private void handleTextMessage(String raw) {
            JSONObject message;
            try {
                message = new JSONObject(raw);
            } catch (Exception e) {
                sendJson(errorJson("Invalid room message."));
                return;
            }

            String type = message.optString("type", "");

            if ("create-room".equals(type) && roomCode == null) {
                String code = makeCode();
                rooms.put(code, new Room(this));
                roomCode = code;
                roomRole = "HOST";

                try {
                    JSONObject reply = new JSONObject();
                    reply.put("type", "room-created");
                    reply.put("code", code);
                    JSONArray urls = new JSONArray();
                    for (String ip : getLocalIps()) {
                        urls.put(ip + ":" + port);
                    }
                    reply.put("hostUrls", urls);
                    sendJson(reply);
                } catch (Exception ignored) {
                }
                return;
            }

            if ("join-room".equals(type) && roomCode == null) {
                String code = message.optString("code", "")
                        .toUpperCase(Locale.ROOT)
                        .replaceAll("[^A-Z0-9]", "");
                if (code.length() > 5) code = code.substring(0, 5);

                Room room = rooms.get(code);
                if (room == null) {
                    sendJson(errorJson("Room not found. Check the code and host address."));
                } else if (room.guest != null && !room.guest.closed) {
                    sendJson(errorJson("That room already has two players."));
                } else {
                    room.guest = this;
                    roomCode = code;
                    roomRole = "GUEST";
                    try {
                        JSONObject joined = new JSONObject();
                        joined.put("type", "room-joined");
                        joined.put("code", code);
                        sendJson(joined);

                        JSONObject opponent = new JSONObject();
                        opponent.put("type", "opponent-joined");
                        room.host.sendJson(opponent);
                    } catch (Exception ignored) {
                    }
                }
                return;
            }

            String code = roomCode;
            Room room = code != null ? rooms.get(code) : null;
            if (room == null) return;

            if ("HOST".equals(roomRole) && HOST_RELAY_TYPES.contains(type)) {
                ClientHandler guest = room.guest;
                if (guest != null && !guest.closed) guest.sendText(raw);
            } else if ("GUEST".equals(roomRole) && GUEST_RELAY_TYPES.contains(type)) {
                room.host.sendText(raw);
            }
        }

        private JSONObject errorJson(String text) {
            JSONObject obj = new JSONObject();
            try {
                obj.put("type", "error");
                obj.put("message", text);
            } catch (Exception ignored) {
            }
            return obj;
        }

        void sendJson(JSONObject obj) {
            sendText(obj.toString());
        }

        void sendText(String text) {
            if (closed) return;
            sendFrame(0x1, text.getBytes(StandardCharsets.UTF_8));
        }

        private void sendFrame(int opcode, byte[] payload) {
            if (closed || out == null) return;
            synchronized (writeLock) {
                try {
                    out.write(0x80 | (opcode & 0x0F));
                    int len = payload.length;
                    if (len <= 125) {
                        out.write(len);
                    } else if (len <= 65535) {
                        out.write(126);
                        out.write((len >> 8) & 0xFF);
                        out.write(len & 0xFF);
                    } else {
                        out.write(127);
                        for (int i = 7; i >= 0; i--) {
                            out.write((int) (((long) len >> (i * 8)) & 0xFF));
                        }
                    }
                    if (len > 0) {
                        out.write(payload);
                    }
                    out.flush();
                } catch (IOException e) {
                    closeQuietly();
                }
            }
        }

        private void handleDisconnect() {
            String code = roomCode;
            if (code == null) return;
            Room room = rooms.get(code);
            if (room == null) return;

            if ("HOST".equals(roomRole)) {
                ClientHandler guest = room.guest;
                if (guest != null && !guest.closed) {
                    try {
                        JSONObject msg = new JSONObject();
                        msg.put("type", "host-left");
                        guest.sendJson(msg);
                    } catch (Exception ignored) {
                    }
                    guest.closeQuietly();
                }
                rooms.remove(code);
            } else if ("GUEST".equals(roomRole) && room.guest == this) {
                room.guest = null;
                try {
                    JSONObject msg = new JSONObject();
                    msg.put("type", "opponent-left");
                    room.host.sendJson(msg);
                } catch (Exception ignored) {
                }
            }
        }

        void closeQuietly() {
            closed = true;
            try {
                socket.close();
            } catch (IOException ignored) {
            }
        }
    }
}
