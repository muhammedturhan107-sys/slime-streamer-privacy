package app.nova.safetimer;

import android.app.Activity;
import android.os.Bundle;
import android.os.CountDownTimer;
import android.graphics.Color;
import android.graphics.Typeface;
import android.view.Gravity;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import java.util.Locale;

public final class MainActivity extends Activity {
    private TextView clock;
    private TextView status;
    private CountDownTimer timer;
    private long remainingMs = 5 * 60_000L;
    private boolean running = false;
    private Button startButton;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(Color.rgb(8, 14, 12));
        getWindow().setNavigationBarColor(Color.rgb(8, 14, 12));
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER);
        root.setPadding(dp(24), dp(24), dp(24), dp(24));
        root.setBackgroundColor(Color.rgb(8, 14, 12));

        TextView title = text("NOVA SAFE TIMER", 22, Color.rgb(110, 255, 160), true);
        root.addView(title, matchWrap());
        TextView subtitle = text("Görevlerini kendin yönet · Çevrimdışı", 14, Color.LTGRAY, false);
        LinearLayout.LayoutParams subLp = matchWrap(); subLp.topMargin = dp(10); root.addView(subtitle, subLp);

        clock = text("05:00", 58, Color.WHITE, true);
        LinearLayout.LayoutParams clockLp = matchWrap(); clockLp.topMargin = dp(42); clockLp.bottomMargin = dp(24); root.addView(clock, clockLp);
        status = text("Hazır", 15, Color.rgb(170, 190, 180), false);
        root.addView(status, matchWrap());

        LinearLayout presets = new LinearLayout(this); presets.setGravity(Gravity.CENTER); presets.setOrientation(LinearLayout.HORIZONTAL);
        addPreset(presets, "1 dk", 1); addPreset(presets, "5 dk", 5); addPreset(presets, "10 dk", 10); addPreset(presets, "25 dk", 25);
        LinearLayout.LayoutParams pLp = matchWrap(); pLp.topMargin = dp(34); root.addView(presets, pLp);

        startButton = button("BAŞLAT");
        LinearLayout.LayoutParams bLp = new LinearLayout.LayoutParams(-1, dp(54)); bLp.topMargin = dp(28); root.addView(startButton, bLp);
        startButton.setOnClickListener(v -> { if (running) pauseTimer(); else startTimer(); });
        Button reset = button("SIFIRLA"); LinearLayout.LayoutParams rLp = new LinearLayout.LayoutParams(-1, dp(48)); rLp.topMargin = dp(12); root.addView(reset, rLp);
        reset.setOnClickListener(v -> resetTimer());
        TextView note = text("Bu uygulama başka uygulamalara dokunmaz veya onlar üzerinde işlem yapmaz.", 12, Color.GRAY, false);
        LinearLayout.LayoutParams nLp = matchWrap(); nLp.topMargin = dp(36); root.addView(note, nLp);
        setContentView(root);
        render();
    }

    private void addPreset(LinearLayout row, String label, int minutes) {
        Button b = button(label); LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, dp(44), 1); lp.setMargins(dp(3), 0, dp(3), 0); row.addView(b, lp);
        b.setTextSize(12); b.setOnClickListener(v -> { if (running) pauseTimer(); remainingMs = minutes * 60_000L; status.setText("Süre seçildi"); render(); });
    }
    private void startTimer() {
        if (remainingMs <= 0) remainingMs = 60_000L;
        running = true; startButton.setText("DURAKLAT"); status.setText("Zamanlayıcı çalışıyor");
        timer = new CountDownTimer(remainingMs, 250) {
            public void onTick(long millis) { remainingMs = millis; render(); }
            public void onFinish() { remainingMs = 0; running = false; timer = null; startButton.setText("BAŞLAT"); status.setText("Süre tamamlandı"); render(); Toast.makeText(MainActivity.this, "Süre tamamlandı", Toast.LENGTH_LONG).show(); }
        }.start();
    }
    private void pauseTimer() { if (timer != null) timer.cancel(); timer = null; running = false; startButton.setText("DEVAM ET"); status.setText("Duraklatıldı"); render(); }
    private void resetTimer() { if (timer != null) timer.cancel(); timer = null; running = false; remainingMs = 5 * 60_000L; startButton.setText("BAŞLAT"); status.setText("Sıfırlandı · 5 dakika"); render(); }
    private void render() { long s = Math.max(0, (remainingMs + 999) / 1000); clock.setText(String.format(Locale.getDefault(), "%02d:%02d", s / 60, s % 60)); }
    private TextView text(String value, int size, int color, boolean bold) { TextView t = new TextView(this); t.setText(value); t.setTextSize(size); t.setTextColor(color); t.setGravity(Gravity.CENTER); if (bold) t.setTypeface(Typeface.DEFAULT, Typeface.BOLD); return t; }
    private Button button(String label) { Button b = new Button(this); b.setText(label); b.setTextColor(Color.WHITE); b.setAllCaps(false); b.setBackgroundTintList(android.content.res.ColorStateList.valueOf(Color.rgb(24, 105, 62))); return b; }
    private LinearLayout.LayoutParams matchWrap() { return new LinearLayout.LayoutParams(-1, -2); }
    private int dp(int v) { return (int)(v * getResources().getDisplayMetrics().density + 0.5f); }
    @Override protected void onDestroy() { if (timer != null) timer.cancel(); super.onDestroy(); }
}
