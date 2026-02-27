"use client";

import { createTheme, ThemeProvider, CssBaseline } from "@mui/material";
import createCache from "@emotion/cache";
import { useServerInsertedHTML } from "next/navigation";
import { CacheProvider } from "@emotion/react";
import { ReactNode, useState } from "react";

const theme = createTheme({
  palette: {
    mode: "dark",
    primary: { main: "#ef4444" },
    secondary: { main: "#0a84ff" },
    background: { default: "#000000", paper: "#1c1c1e" },
    divider: "#2c2c2e",
    text: { primary: "#ffffff", secondary: "#8e8e93" },
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily:
      '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", Arial, sans-serif',
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: { body: { background: "#000" } },
    },
    MuiList: {
      defaultProps: { disablePadding: true },
    },
    MuiListItem: {
      styleOverrides: { root: { paddingLeft: 16, paddingRight: 16 } },
    },
    MuiDivider: {
      styleOverrides: { root: { borderColor: "#2c2c2e" } },
    },
    MuiFab: {
      styleOverrides: {
        root: { width: 72, height: 72, boxShadow: "none" },
      },
    },
  },
});

export function ThemeRegistry({ children }: { children: ReactNode }) {
  const [{ cache, flush }] = useState(() => {
    const cache = createCache({ key: "mui" });
    cache.compat = true;
    const prevInsert = cache.insert.bind(cache);
    let inserted: string[] = [];
    cache.insert = (...args) => {
      const serialized = args[1];
      if (cache.inserted[serialized.name] === undefined) {
        inserted.push(serialized.name);
      }
      return prevInsert(...args);
    };
    const flush = () => {
      const prevInserted = inserted;
      inserted = [];
      return prevInserted;
    };
    return { cache, flush };
  });

  useServerInsertedHTML(() => {
    const names = flush();
    if (names.length === 0) return null;
    let styles = "";
    for (const name of names) {
      styles += cache.inserted[name];
    }
    return (
      <style
        key={cache.key}
        data-emotion={`${cache.key} ${names.join(" ")}`}
        dangerouslySetInnerHTML={{ __html: styles }}
      />
    );
  });

  return (
    <CacheProvider value={cache}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </CacheProvider>
  );
}
