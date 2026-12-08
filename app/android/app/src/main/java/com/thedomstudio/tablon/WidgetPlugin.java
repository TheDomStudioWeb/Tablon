package com.thedomstudio.tablon;

import android.content.Context;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Guarda en el teléfono el resumen de tu club que arma la web de Tablón y redibuja el widget. */
@CapacitorPlugin(name = "TablonWidget")
public class WidgetPlugin extends Plugin {
    @PluginMethod
    public void publicar(PluginCall call) {
        Context ctx = getContext();
        ctx.getSharedPreferences(TablonWidget.PREFS, Context.MODE_PRIVATE).edit()
                .putString("json", call.getString("json", "{}")).apply();
        try { TablonWidget.actualizarTodos(ctx); } catch (Exception ignored) { }
        call.resolve();
    }
}
