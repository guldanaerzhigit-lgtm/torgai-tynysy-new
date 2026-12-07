import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import $ from "jquery";
import "summernote/dist/summernote-lite.css";
import App from "./App";
import "./styles.css";

// Summernote reads the global jQuery while its module is being evaluated.
// Set the globals first, then load the plugin modules.
(window as any).jQuery = $;
(window as any).$ = $;

async function bootstrap() {
  await import("summernote/dist/summernote-lite.js");
  await import("summernote/dist/lang/summernote-ru-RU.js");
  await import("./summernote-kk-KZ");

  ReactDOM.createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </React.StrictMode>
  );
}

bootstrap().catch((error) => {
  console.error("Application startup failed:", error);
});
