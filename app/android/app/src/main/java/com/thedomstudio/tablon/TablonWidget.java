package com.thedomstudio.tablon;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.util.Base64;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/**
 * Widget de Tablón: tu club, su posición, el próximo partido con cuenta regresiva,
 * el marcador en vivo mientras juega y el último resultado.
 * Lee el resumen que publica la app (WidgetPlugin → SharedPreferences) y, durante el partido,
 * consulta el marcador directo en la base de datos pública de resultados.
 */
public class TablonWidget extends AppWidgetProvider {
    static final String PREFS = "tablon_widget";
    static final String REFRESCAR = "com.thedomstudio.tablon.REFRESCAR";
    private static final long MIN = 60000L;
    private static final Locale AR = new Locale("es", "AR");

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        actualizar(ctx, mgr, ids);
        buscarVivo(ctx, goAsync());
    }

    @Override
    public void onReceive(Context ctx, Intent intent) {
        super.onReceive(ctx, intent);
        if (REFRESCAR.equals(intent.getAction())) {
            actualizarTodos(ctx);
            buscarVivo(ctx, goAsync());
        }
    }

    /** Redibuja todos los widgets de Tablón que haya en la pantalla. */
    public static void actualizarTodos(Context ctx) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, TablonWidget.class));
        if (ids != null && ids.length > 0) actualizar(ctx, mgr, ids);
    }

    private static JSONObject datos(Context ctx) {
        try { return new JSONObject(ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("json", "{}")); }
        catch (Exception e) { return new JSONObject(); }
    }

    /** El partido que importa ahora: el que se está jugando (o por empezar), si no el próximo. */
    private static JSONObject partidoActual(JSONObject o, boolean soloEnVentana) {
        JSONArray pr = o.optJSONArray("prox");
        if (pr == null) return null;
        long ahora = System.currentTimeMillis();
        for (int i = 0; i < pr.length(); i++) {
            JSONObject p = pr.optJSONObject(i);
            if (p == null) continue;
            long ts = p.optLong("ts", 0);
            boolean enVentana = ts > 0 && ahora >= ts - 15 * MIN && ahora <= ts + 150 * MIN;
            if (enVentana) return p;
            if (!soloEnVentana && (ts == 0 || ts > ahora)) return p;
        }
        return null;
    }

    private static Bitmap escudo(String dataUrl) {
        try {
            if (dataUrl == null || !dataUrl.startsWith("data:")) return null;
            byte[] b = Base64.decode(dataUrl.substring(dataUrl.indexOf(',') + 1), Base64.DEFAULT);
            return BitmapFactory.decodeByteArray(b, 0, b.length);
        } catch (Exception e) { return null; }
    }

    private static void ponerEscudo(RemoteViews v, int id, String dataUrl) {
        Bitmap bm = escudo(dataUrl);
        if (bm != null) { v.setImageViewBitmap(id, bm); v.setViewVisibility(id, View.VISIBLE); }
        else v.setViewVisibility(id, View.GONE);
    }

    static void actualizar(Context ctx, AppWidgetManager mgr, int[] ids) {
        JSONObject o = datos(ctx);
        SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        Intent abrir = new Intent(ctx, MainActivity.class);
        PendingIntent piAbrir = PendingIntent.getActivity(ctx, 0, abrir, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Intent ref = new Intent(ctx, TablonWidget.class).setAction(REFRESCAR);
        PendingIntent piRef = PendingIntent.getBroadcast(ctx, 1, ref, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        for (int wid : ids) {
            RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.tablon_widget);
            v.setOnClickPendingIntent(R.id.w_raiz, piAbrir);
            v.setOnClickPendingIntent(R.id.w_act, piRef);

            if (o.optInt("sin", 0) == 1 || o.optString("n", "").isEmpty()) {
                v.setTextViewText(R.id.w_club, "Tablón");
                v.setTextViewText(R.id.w_tabla, "Abrí la app y elegí tu club");
                v.setViewVisibility(R.id.w_esc, View.GONE);
                v.setTextViewText(R.id.w_estado, "");
                v.setTextViewText(R.id.w_marcador, "⚽");
                v.setTextViewText(R.id.w_rival, "");
                v.setViewVisibility(R.id.w_resc, View.GONE);
                v.setTextViewText(R.id.w_ult, "");
                v.setTextViewText(R.id.w_act, "↻");
                mgr.updateAppWidget(wid, v);
                continue;
            }

            v.setTextViewText(R.id.w_club, o.optString("n"));
            int pos = o.optInt("pos", 0);
            v.setTextViewText(R.id.w_tabla, (pos > 0 ? pos + ".º · " : "") + o.optInt("pts", 0) + " pts · " + o.optString("comp") + " · " + o.optString("tabla"));
            ponerEscudo(v, R.id.w_esc, o.optString("esc", null));

            JSONObject p = partidoActual(o, false);
            if (p == null) {
                v.setTextViewText(R.id.w_estado, "SIN PARTIDOS POR JUGAR");
                v.setTextViewText(R.id.w_marcador, "—");
                v.setTextViewText(R.id.w_rival, "");
                v.setViewVisibility(R.id.w_resc, View.GONE);
            } else {
                boolean loc = p.optBoolean("loc");
                v.setTextViewText(R.id.w_rival, "vs " + p.optString("rn") + (loc ? " (L)" : " (V)"));
                ponerEscudo(v, R.id.w_resc, p.optString("resc", null));
                // Marcador: el que guardó la app, o el que trajo la consulta en vivo (más nuevo)
                JSONObject rs = p.optJSONObject("rs");
                try { String viv = sp.getString("vivo_" + p.optString("id"), null); if (viv != null) rs = new JSONObject(viv); } catch (Exception ignored) { }
                String e = rs == null ? "" : rs.optString("e", "");
                if ("J".equals(e) || "F".equals(e)) {
                    int l = rs.optInt("l", 0), vv = rs.optInt("v", 0), mio = loc ? l : vv, suyo = loc ? vv : l;
                    v.setTextViewText(R.id.w_marcador, mio + " - " + suyo);
                    String min = rs.has("min") && !rs.isNull("min") ? " · " + rs.optInt("min") + "'" : "";
                    v.setTextViewText(R.id.w_estado, "J".equals(e) ? "● EN VIVO" + min : "FINAL");
                } else {
                    long ts = p.optLong("ts", 0), falta = ts - System.currentTimeMillis();
                    String hora = p.optString("hora", "");
                    v.setTextViewText(R.id.w_estado, "PRÓXIMO · FECHA " + p.optInt("fecha"));
                    if (ts <= 0) v.setTextViewText(R.id.w_marcador, "A definir");
                    else if (falta <= 0) v.setTextViewText(R.id.w_marcador, "¡Ya empieza!");
                    else if (falta < 24 * 60 * MIN) {
                        long h = falta / (60 * MIN), m = (falta / MIN) % 60;
                        v.setTextViewText(R.id.w_marcador, h > 0 ? h + " h " + m + " min" : m + " min");
                    } else {
                        long d = falta / (24 * 60 * MIN);
                        v.setTextViewText(R.id.w_marcador, d + (d == 1 ? " día" : " días"));
                    }
                    if (ts > 0) {
                        String f = new SimpleDateFormat("EEE d/M", AR).format(new Date(ts));
                        v.setTextViewText(R.id.w_estado, "PRÓXIMO · " + f.toUpperCase(AR).replace(".", "") + (hora.isEmpty() ? "" : " · " + hora));
                    }
                }
            }

            JSONObject u = o.optJSONObject("ult");
            if (u != null) {
                int gf = u.optInt("gf"), gc = u.optInt("gc");
                String r = gf > gc ? "G" : gf == gc ? "E" : "P";
                v.setTextViewText(R.id.w_ult, "Último: " + gf + "-" + gc + " vs " + u.optString("rn") + "  " + r);
            } else v.setTextViewText(R.id.w_ult, "");

            long ts = o.optLong("ts", 0), vivoAt = sp.getLong("vivoAt", 0), ultimo = Math.max(ts, vivoAt);
            if (ultimo > 0) {
                long m = (System.currentTimeMillis() - ultimo) / MIN;
                v.setTextViewText(R.id.w_act, "↻ " + (m < 1 ? "recién" : m < 60 ? "hace " + m + " min" : m < 1440 ? "hace " + (m / 60) + " h" : "hace " + (m / 1440) + " d"));
            } else v.setTextViewText(R.id.w_act, "↻");
            mgr.updateAppWidget(wid, v);
        }
    }

    /** Durante el partido trae el marcador de la base pública y se vuelve a programar cada 3 minutos. */
    private static void buscarVivo(final Context ctx, final PendingResult pr) {
        final JSONObject o = datos(ctx);
        final JSONObject p = partidoActual(o, true);
        if (p == null) { if (pr != null) pr.finish(); return; }
        new Thread(() -> {
            try {
                String id = p.optString("id"), c = p.optString("c");
                String proyecto = o.optString("proyecto", "tablon-app");
                String url = "https://firestore.googleapis.com/v1/projects/" + proyecto + "/databases/(default)/documents/resultados/" + c
                        + "?mask.fieldPaths=" + URLEncoder.encode("m.`" + id + "`", "UTF-8");
                HttpURLConnection cn = (HttpURLConnection) new URL(url).openConnection();
                cn.setConnectTimeout(8000); cn.setReadTimeout(8000);
                StringBuilder sb = new StringBuilder();
                try (BufferedReader br = new BufferedReader(new InputStreamReader(cn.getInputStream(), "UTF-8"))) {
                    String ln; while ((ln = br.readLine()) != null) sb.append(ln);
                }
                JSONObject doc = new JSONObject(sb.toString());
                JSONObject f = doc.optJSONObject("fields");
                JSONObject m = f == null ? null : f.optJSONObject("m");
                JSONObject mf = m == null ? null : m.optJSONObject("mapValue");
                JSONObject ff = mf == null ? null : mf.optJSONObject("fields");
                JSONObject r = ff == null ? null : ff.optJSONObject(id);
                JSONObject rf = r == null ? null : r.optJSONObject("mapValue");
                JSONObject x = rf == null ? null : rf.optJSONObject("fields");
                SharedPreferences.Editor ed = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit();
                if (x != null) {
                    JSONObject vivo = new JSONObject();
                    vivo.put("l", num(x.optJSONObject("l")));
                    vivo.put("v", num(x.optJSONObject("v")));
                    JSONObject e = x.optJSONObject("e");
                    vivo.put("e", e == null ? "" : e.optString("stringValue", ""));
                    if (x.has("min")) vivo.put("min", num(x.optJSONObject("min")));
                    ed.putString("vivo_" + id, vivo.toString());
                }
                ed.putLong("vivoAt", System.currentTimeMillis()).apply();
                actualizarTodos(ctx);
            } catch (Exception ignored) {
            } finally {
                programar(ctx, 3 * MIN);
                if (pr != null) pr.finish();
            }
        }).start();
    }

    private static int num(JSONObject v) {
        if (v == null) return 0;
        if (v.has("integerValue")) return Integer.parseInt(v.optString("integerValue", "0"));
        if (v.has("doubleValue")) return (int) v.optDouble("doubleValue", 0);
        return 0;
    }

    private static void programar(Context ctx, long en) {
        try {
            AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
            Intent i = new Intent(ctx, TablonWidget.class).setAction(REFRESCAR);
            PendingIntent pi = PendingIntent.getBroadcast(ctx, 2, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            am.setAndAllowWhileIdle(AlarmManager.RTC, System.currentTimeMillis() + en, pi);
        } catch (Exception ignored) { }
    }
}
