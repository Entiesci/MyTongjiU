package com.example.tongjimobile;

import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.widget.Button;
import android.widget.RadioGroup;
import android.widget.TextView;
import android.widget.Toast;

import androidx.appcompat.app.AlertDialog;
import androidx.appcompat.app.AppCompatActivity;
import androidx.appcompat.app.AppCompatDelegate;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class SettingsActivity extends AppCompatActivity {

    private static final String LATEST_RELEASE_API =
            "https://api.github.com/repos/Entiesci/MyTongjiU/releases/latest";

    private Button checkUpdateButton;
    private TextView updateStatus;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        setContentView(R.layout.activity_settings);

        ViewCompat.setOnApplyWindowInsetsListener(findViewById(R.id.settingsRoot), (view, insets) -> {
            Insets bars = insets.getInsets(
                    WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.ime()
            );
            view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            return insets;
        });

        boolean dark = isDarkMode();
        WindowInsetsControllerCompat controller =
                WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        controller.setAppearanceLightStatusBars(!dark);
        controller.setAppearanceLightNavigationBars(!dark);
        getWindow().setStatusBarColor(Color.TRANSPARENT);
        getWindow().setNavigationBarColor(Color.TRANSPARENT);

        com.google.android.material.appbar.MaterialToolbar toolbar = findViewById(R.id.toolbar);
        toolbar.setNavigationOnClickListener(v -> finish());

        ((TextView) findViewById(R.id.appVersionValue)).setText(getAppVersion());
        ((TextView) findViewById(R.id.scriptVersionValue)).setText(readScriptVersion());

        setupThemeSelector();

        checkUpdateButton = findViewById(R.id.checkUpdateButton);
        updateStatus = findViewById(R.id.updateStatus);
        checkUpdateButton.setOnClickListener(v -> checkForUpdates());
    }

    private void setupThemeSelector() {
        RadioGroup group = findViewById(R.id.themeGroup);
        int mode = ThemePrefs.getNightMode(this);

        if (mode == AppCompatDelegate.MODE_NIGHT_NO) {
            group.check(R.id.themeLight);
        } else if (mode == AppCompatDelegate.MODE_NIGHT_YES) {
            group.check(R.id.themeDark);
        } else {
            group.check(R.id.themeSystem);
        }

        group.setOnCheckedChangeListener((radioGroup, checkedId) -> {
            int newMode;
            if (checkedId == R.id.themeDark) {
                newMode = AppCompatDelegate.MODE_NIGHT_YES;
            } else if (checkedId == R.id.themeLight) {
                newMode = AppCompatDelegate.MODE_NIGHT_NO;
            } else {
                newMode = AppCompatDelegate.MODE_NIGHT_FOLLOW_SYSTEM;
            }

            if (newMode != ThemePrefs.getNightMode(this)) {
                ThemePrefs.setNightMode(this, newMode);
            }
        });
    }

    private boolean isDarkMode() {
        int mask = getResources().getConfiguration().uiMode
                & Configuration.UI_MODE_NIGHT_MASK;
        return mask == Configuration.UI_MODE_NIGHT_YES;
    }

    private String getAppVersion() {
        try {
            return getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
        } catch (Exception e) {
            return getString(R.string.unknown);
        }
    }

    private String readScriptVersion() {
        Pattern pattern = Pattern.compile("@version\\s+([0-9.]+)");
        try (InputStream input = getAssets().open("tongji-mobile.user.js");
             BufferedReader reader = new BufferedReader(
                     new InputStreamReader(input, StandardCharsets.UTF_8))) {
            String line;
            while ((line = reader.readLine()) != null) {
                Matcher matcher = pattern.matcher(line);
                if (matcher.find()) {
                    return matcher.group(1);
                }
            }
        } catch (Exception ignored) {
        }
        return getString(R.string.unknown);
    }

    private void checkForUpdates() {
        checkUpdateButton.setEnabled(false);
        updateStatus.setText(R.string.checking_update);

        new Thread(() -> {
            HttpURLConnection connection = null;
            try {
                URL url = new URL(LATEST_RELEASE_API);
                connection = (HttpURLConnection) url.openConnection();
                connection.setConnectTimeout(10000);
                connection.setReadTimeout(10000);
                connection.setRequestProperty("Accept", "application/vnd.github+json");
                connection.setRequestProperty("User-Agent", "MyTongjiU-Android");

                int code = connection.getResponseCode();
                if (code == 404) {
                    runOnUiThread(() -> {
                        checkUpdateButton.setEnabled(true);
                        updateStatus.setText(R.string.update_none);
                    });
                    return;
                }

                if (code != 200) {
                    runOnUiThread(() -> {
                        checkUpdateButton.setEnabled(true);
                        updateStatus.setText(getString(R.string.update_failed) + "（HTTP " + code + "）");
                    });
                    return;
                }

                String body = readStream(connection.getInputStream());
                JSONObject release = new JSONObject(body);
                String tag = release.optString("tag_name", "").trim();
                String htmlUrl = release.optString("html_url", "").trim();
                String releaseBody = release.optString("body", "").trim();
                String latestVersion = tag.replaceFirst("^[vV]", "");
                String currentVersion = getAppVersion();

                int compare = compareVersions(latestVersion, currentVersion);

                runOnUiThread(() -> {
                    checkUpdateButton.setEnabled(true);
                    if (compare > 0) {
                        updateStatus.setText(getString(R.string.update_found_title, latestVersion));
                        String message = releaseBody.isEmpty()
                                ? getString(R.string.update_found_message)
                                : releaseBody + "\n\n" + getString(R.string.update_found_message);
                        new AlertDialog.Builder(SettingsActivity.this)
                                .setTitle(getString(R.string.update_found_title, latestVersion))
                                .setMessage(message)
                                .setPositiveButton(R.string.go_download, (dialog, which) -> {
                                    if (!htmlUrl.isEmpty()) openUrl(htmlUrl);
                                })
                                .setNegativeButton(R.string.cancel, null)
                                .show();
                    } else {
                        updateStatus.setText(R.string.update_latest);
                    }
                });
            } catch (Exception e) {
                runOnUiThread(() -> {
                    checkUpdateButton.setEnabled(true);
                    updateStatus.setText(R.string.update_failed);
                });
            } finally {
                if (connection != null) connection.disconnect();
            }
        }).start();
    }

    private String readStream(InputStream input) throws Exception {
        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(input, StandardCharsets.UTF_8))) {
            StringBuilder builder = new StringBuilder();
            String line;
            while ((line = reader.readLine()) != null) {
                builder.append(line).append('\n');
            }
            return builder.toString();
        }
    }

    private int compareVersions(String left, String right) {
        int[] a = parseVersion(left);
        int[] b = parseVersion(right);
        int length = Math.max(a.length, b.length);
        for (int i = 0; i < length; i++) {
            int va = i < a.length ? a[i] : 0;
            int vb = i < b.length ? b[i] : 0;
            if (va != vb) return Integer.compare(va, vb);
        }
        return 0;
    }

    private int[] parseVersion(String value) {
        String cleaned = value == null ? "" : value.replaceAll("[^0-9.]", "");
        if (cleaned.isEmpty()) return new int[]{0};
        String[] parts = cleaned.split("\\.");
        int[] result = new int[parts.length];
        for (int i = 0; i < parts.length; i++) {
            try {
                result[i] = Integer.parseInt(parts[i]);
            } catch (NumberFormatException e) {
                result[i] = 0;
            }
        }
        return result;
    }

    private void openUrl(String url) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
        } catch (Exception e) {
            Toast.makeText(this, "无法打开链接", Toast.LENGTH_SHORT).show();
        }
    }
}
