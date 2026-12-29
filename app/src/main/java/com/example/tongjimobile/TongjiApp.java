package com.example.tongjimobile;

import android.app.Application;

import androidx.appcompat.app.AppCompatDelegate;

public class TongjiApp extends Application {

    @Override
    public void onCreate() {
        super.onCreate();
        AppCompatDelegate.setDefaultNightMode(ThemePrefs.getNightMode(this));
    }
}
