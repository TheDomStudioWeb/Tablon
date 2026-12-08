package com.thedomstudio.tablon;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Plugin propio: la app le pasa al widget el resumen de tu club
        registerPlugin(WidgetPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
