import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./styles/base.css";
import "./styles/layout.css";
import "./styles/header.css";
import "./styles/sidebar.css";
import "./styles/cards.css";

import { registerSW } from 'virtual:pwa-register'

const updateSW = registerSW({
    onNeedRefresh() {
        if (confirm('Mise à jour dispo. Recharger ?')) updateSW(true)
    },
    onOfflineReady() {
        console.log('PWA prête hors-ligne')
    },
})

createRoot(document.getElementById('root')).render(
    <App />
)
