"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  Download,
  Filter,
  Terminal,
  Trash2,
  Activity,
  CheckCircle2,
  AlertCircle,
  Wifi,
  WifiOff,
} from "lucide-react";

type LogType =
  | "success"
  | "error"
  | "warning"
  | "info"
  | "debug";

type LogItem = {
  type: LogType;
  message: string;
  timestamp: string;
  source: string;
};

type LogFilterMode = "all" | "error" | "success";

type ConnectionStatus =
  | "connecting"
  | "connected"
  | "disconnected";

const typeStyles: Record<LogType, string> = {
  success: "bg-emerald-50 text-emerald-700",
  error: "bg-red-50 text-red-600",
  warning: "bg-amber-50 text-amber-700",
  info: "bg-blue-50 text-blue-700",
  debug: "bg-surface text-secondary-text",
};

const filters: {
  value: LogFilterMode;
  label: string;
  shortcut: string;
}[] = [
  { value: "all", label: "All", shortcut: "0" },
  { value: "error", label: "Errors", shortcut: "1" },
  { value: "success", label: "Success", shortcut: "2" },
];

export default function SystemLogsPage() {
  const [logs, setLogs] = useState<LogItem[]>([]);
  const [filterMode, setFilterMode] =
    useState<LogFilterMode>("all");

  const [connectionStatus, setConnectionStatus] =
    useState<ConnectionStatus>("connecting");

  const logContainerRef =
    useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const socketUrl =
      process.env.NEXT_PUBLIC_SOCKET_URL ||
      "ws://localhost:6008";

    let socket: WebSocket;

    try {
      socket = new WebSocket(socketUrl);
    } catch {
      setConnectionStatus("disconnected");
      return;
    }

    socket.onopen = () => {
      setConnectionStatus("connected");
    };

    socket.onclose = () => {
      setConnectionStatus("disconnected");
    };

    socket.onerror = () => {
      setConnectionStatus("disconnected");
    };

    socket.onmessage = (event: MessageEvent) => {
      try {
        const parsed = JSON.parse(
          String(event.data)
        ) as LogItem;

        if (
          !parsed ||
          typeof parsed.message !== "string" ||
          !Object.prototype.hasOwnProperty.call(
            typeStyles,
            parsed.type
          )
        ) {
          console.log("Invalid log format");
          return;
        }

        const normalizedLog: LogItem = {
          type: parsed.type,
          message: parsed.message,
          timestamp:
            parsed.timestamp || new Date().toISOString(),
          source: parsed.source || "system",
        };

        setLogs((previous) => [
          ...previous,
          normalizedLog,
        ]);
      } catch {
        console.log("Invalid log format");
      }
    };

    return () => {
      socket.onopen = null;
      socket.onclose = null;
      socket.onerror = null;
      socket.onmessage = null;
      socket.close();
    };
  }, []);

  const filteredLogs = useMemo(() => {
    if (filterMode === "all") return logs;

    return logs.filter(
      (item) => item.type === filterMode
    );
  }, [logs, filterMode]);

  const successCount = useMemo(
    () =>
      logs.filter((item) => item.type === "success")
        .length,
    [logs]
  );

  const errorCount = useMemo(
    () =>
      logs.filter((item) => item.type === "error")
        .length,
    [logs]
  );

  useEffect(() => {
    const container = logContainerRef.current;

    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }, [filteredLogs]);

  useEffect(() => {
    const handleKeyPress = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;

      if (
        event.ctrlKey ||
        event.altKey ||
        event.metaKey ||
        (target &&
          (["INPUT", "TEXTAREA", "SELECT"].includes(
            target.tagName
          ) ||
            target.isContentEditable))
      ) {
        return;
      }

      if (event.key === "0") setFilterMode("all");
      if (event.key === "1") setFilterMode("error");
      if (event.key === "2") setFilterMode("success");
    };

    window.addEventListener(
      "keydown",
      handleKeyPress
    );

    return () => {
      window.removeEventListener(
        "keydown",
        handleKeyPress
      );
    };
  }, []);

  const downloadLogs = () => {
    const content = filteredLogs
      .map((log) => {
        const date = new Date(
          log.timestamp
        ).toLocaleString();

        return `[${date}] [${log.type.toUpperCase()}] [${log.source}] ${log.message}`;
      })
      .join("\n");

    const blob = new Blob([content], {
      type: "text/plain;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = `logs-${filterMode}-${Date.now()}.txt`;

    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();

    URL.revokeObjectURL(url);
  };

  const stats = [
    {
      title: "Total Logs",
      value: logs.length,
      description: "All recorded system events",
      icon: Activity,
      color: "text-primary",
      background: "bg-primary/10",
    },
    {
      title: "Successful Events",
      value: successCount,
      description: "Successfully completed events",
      icon: CheckCircle2,
      color: "text-emerald-600",
      background: "bg-emerald-50",
    },
    {
      title: "System Errors",
      value: errorCount,
      description: "Recorded error events",
      icon: AlertCircle,
      color: "text-red-500",
      background: "bg-red-50",
    },
  ];

  return (
    <div className="w-full space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-primary-text">
            System Logs
          </h1>

          <p className="mt-1 text-sm text-secondary-text">
            Monitor system activity and real-time events.
          </p>
        </div>

        <div
          role="status"
          className={`inline-flex w-fit items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium ${
            connectionStatus === "connected"
              ? "bg-emerald-50 text-emerald-700"
              : connectionStatus === "connecting"
                ? "bg-amber-50 text-amber-700"
                : "bg-red-50 text-red-600"
          }`}
        >
          {connectionStatus === "connected" ? (
            <Wifi size={14} />
          ) : (
            <WifiOff size={14} />
          )}

          {connectionStatus === "connected"
            ? "Live Connection"
            : connectionStatus === "connecting"
              ? "Connecting..."
              : "Disconnected"}
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.title}
              className="rounded-xl border border-border bg-background p-5 shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-secondary-text">
                    {stat.title}
                  </p>

                  <h2 className="mt-3 text-2xl font-semibold text-primary-text">
                    {stat.value.toLocaleString()}
                  </h2>
                </div>

                <div
                  className={`flex size-11 shrink-0 items-center justify-center rounded-lg ${stat.background} ${stat.color}`}
                >
                  <Icon size={21} />
                </div>
              </div>

              <p className="mt-3 text-xs text-secondary-text">
                {stat.description}
              </p>
            </div>
          );
        })}
      </div>

      {/* Logs Console */}
      <section className="overflow-hidden rounded-xl border border-border bg-background shadow-sm">
        <div className="flex flex-col gap-4 border-b border-border p-5 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Terminal size={20} />
            </div>

            <div>
              <h2 className="text-base font-semibold text-primary-text">
                Live Console
              </h2>

              <p className="mt-1 text-xs text-secondary-text">
                Real-time system event stream
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center rounded-lg border border-border bg-surface p-1">
              <Filter
                size={15}
                className="mx-2 text-muted-text"
              />

              {filters.map((filter) => (
                <button
                  key={filter.value}
                  type="button"
                  aria-pressed={
                    filterMode === filter.value
                  }
                  onClick={() =>
                    setFilterMode(filter.value)
                  }
                  className={`rounded-md px-3 py-2 text-xs font-medium transition ${
                    filterMode === filter.value
                      ? "bg-primary text-white"
                      : "text-secondary-text hover:text-primary-text"
                  }`}
                >
                  {filter.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={downloadLogs}
              disabled={filteredLogs.length === 0}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 text-sm font-medium text-primary-text transition hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Download size={16} />
              Export
            </button>

            <button
              type="button"
              onClick={() => setLogs([])}
              disabled={logs.length === 0}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-red-100 bg-red-50 px-4 text-sm font-medium text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Trash2 size={16} />
              Clear
            </button>
          </div>
        </div>

        {/* Logs Content */}
        <div
          ref={logContainerRef}
          className="h-[55vh] min-h-80 overflow-y-auto bg-surface p-4 sm:p-5"
        >
          {filteredLogs.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
              <div className="flex size-14 items-center justify-center rounded-full border border-border bg-background text-muted-text">
                <Terminal size={26} />
              </div>

              <h3 className="text-sm font-semibold text-primary-text">
                {logs.length === 0
                  ? "No logs yet"
                  : "No matching logs"}
              </h3>

              <p className="max-w-xs text-sm text-secondary-text">
                {connectionStatus === "disconnected"
                  ? "The log server is disconnected."
                  : logs.length === 0
                    ? "New system events will appear here."
                    : "No events match the selected filter."}
              </p>
            </div>
          ) : (
            <div className="space-y-2 font-mono text-xs leading-6">
              {filteredLogs.map((log, index) => (
                <div
                  key={`${log.timestamp}-${index}`}
                  className="flex flex-wrap items-start gap-3 rounded-lg border border-border bg-background px-4 py-3 transition hover:border-primary/30"
                >
                  <span className="shrink-0 text-muted-text">
                    {new Date(
                      log.timestamp
                    ).toLocaleTimeString()}
                  </span>

                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${typeStyles[log.type]}`}
                  >
                    {log.type.toUpperCase()}
                  </span>

                  <span className="shrink-0 rounded-md border border-border bg-surface px-2 text-[11px] text-secondary-text">
                    {log.source}
                  </span>

                  <span className="min-w-0 flex-1 break-words text-primary-text">
                    {log.message}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Console Footer */}
        <div className="flex flex-col gap-3 border-t border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-secondary-text">
            Showing {filteredLogs.length} of {logs.length} logs
          </p>

          <div className="flex flex-wrap items-center gap-3">
            {filters.map((filter) => (
              <div
                key={filter.value}
                className="flex items-center gap-1.5 text-xs text-secondary-text"
              >
                <kbd className="rounded border border-border bg-surface px-2 py-0.5 font-mono text-primary-text">
                  {filter.shortcut}
                </kbd>

                {filter.label}
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}