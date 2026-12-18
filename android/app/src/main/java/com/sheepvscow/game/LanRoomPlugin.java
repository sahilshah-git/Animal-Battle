package com.sheepvscow.game;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.List;

@CapacitorPlugin(name = "LanRoom")
public class LanRoomPlugin extends Plugin {
    private final LanRoomServer server = new LanRoomServer();

    @PluginMethod
    public void startServer(PluginCall call) {
        try {
            int requestedPort = call.getInt("port", LanRoomServer.DEFAULT_PORT);
            int port = server.start(requestedPort);
            List<String> ips = server.getLocalIps();

            JSArray ipArray = new JSArray();
            JSArray hostUrls = new JSArray();
            for (String ip : ips) {
                ipArray.put(ip);
                hostUrls.put(ip + ":" + port);
            }

            JSObject ret = new JSObject();
            ret.put("port", port);
            ret.put("ips", ipArray);
            ret.put("hostUrls", hostUrls);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Failed to start local Wi-Fi room server: " + e.getMessage(), e);
        }
    }

    @PluginMethod
    public void stopServer(PluginCall call) {
        server.stop();
        JSObject ret = new JSObject();
        ret.put("stopped", true);
        call.resolve(ret);
    }

    @Override
    protected void handleOnDestroy() {
        server.stop();
        super.handleOnDestroy();
    }
}
