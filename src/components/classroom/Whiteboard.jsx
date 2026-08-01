import { useCallback, useEffect, useRef, useState } from "react";
import { Pencil, Eraser, Trash2, Undo2, Download } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { cn } from "../../lib/cn";

const COLOURS = ["#0B0B0F", "#6D28D9", "#DC2626", "#059669", "#2563EB", "#D97706"];
const SIZES = [2, 4, 8];

/**
 * A shared whiteboard for working through a problem together.
 *
 * Strokes are broadcast over a Supabase realtime channel rather than written
 * to the database — a lesson generates thousands of points and none of them
 * are worth persisting. Someone joining late asks the room for the current
 * state and the first peer to answer replays it.
 *
 * The canvas is drawn at a fixed logical size (1600×1000) and scaled to fit,
 * so both people see the same picture regardless of screen size.
 */
const BOARD_W = 1600;
const BOARD_H = 1000;

export function Whiteboard({ roomId, userId, className }) {
  const canvasRef = useRef(null);
  const channelRef = useRef(null);
  const strokesRef = useRef([]); // committed strokes, kept for redraw/undo
  const currentRef = useRef(null);
  const drawingRef = useRef(false);

  const [tool, setTool] = useState("pen");
  const [colour, setColour] = useState(COLOURS[1]);
  const [size, setSize] = useState(SIZES[1]);
  const [peerCount, setPeerCount] = useState(0);

  /* ------------------------------ rendering ------------------------------ */

  const drawStroke = useCallback((ctx, stroke) => {
    if (!stroke?.points?.length) return;
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = stroke.tool === "eraser" ? "#FFFFFF" : stroke.colour;
    ctx.lineWidth = stroke.tool === "eraser" ? stroke.size * 6 : stroke.size;
    ctx.beginPath();
    ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
    for (const point of stroke.points.slice(1)) ctx.lineTo(point.x, point.y);
    ctx.stroke();
    ctx.restore();
  }, []);

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, BOARD_W, BOARD_H);
    for (const stroke of strokesRef.current) drawStroke(ctx, stroke);
    if (currentRef.current) drawStroke(ctx, currentRef.current);
  }, [drawStroke]);

  useEffect(() => {
    redraw();
  }, [redraw]);

  /* ------------------------------ realtime ------------------------------- */

  useEffect(() => {
    if (!roomId) return;

    const channel = supabase.channel(`whiteboard:${roomId}`, {
      config: { broadcast: { self: false }, presence: { key: userId || "anon" } },
    });

    channel
      .on("broadcast", { event: "stroke" }, ({ payload }) => {
        strokesRef.current.push(payload.stroke);
        redraw();
      })
      .on("broadcast", { event: "clear" }, () => {
        strokesRef.current = [];
        redraw();
      })
      .on("broadcast", { event: "undo" }, ({ payload }) => {
        strokesRef.current = strokesRef.current.filter((s) => s.id !== payload.strokeId);
        redraw();
      })
      // A late joiner asks for the board; whoever has strokes answers.
      .on("broadcast", { event: "sync-request" }, () => {
        if (strokesRef.current.length) {
          channel.send({ type: "broadcast", event: "sync-state", payload: { strokes: strokesRef.current } });
        }
      })
      .on("broadcast", { event: "sync-state" }, ({ payload }) => {
        if (!strokesRef.current.length && payload?.strokes?.length) {
          strokesRef.current = payload.strokes;
          redraw();
        }
      })
      .on("presence", { event: "sync" }, () => {
        setPeerCount(Math.max(0, Object.keys(channel.presenceState() || {}).length - 1));
      })
      .subscribe(async (status) => {
        if (status !== "SUBSCRIBED") return;
        await channel.track({ userId });
        channel.send({ type: "broadcast", event: "sync-request", payload: {} });
      });

    channelRef.current = channel;
    return () => {
      supabase.removeChannel(channel);
      channelRef.current = null;
    };
  }, [roomId, userId, redraw]);

  /* ------------------------------- input --------------------------------- */

  const pointFromEvent = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * BOARD_W,
      y: ((e.clientY - rect.top) / rect.height) * BOARD_H,
    };
  };

  const start = (e) => {
    e.preventDefault();
    canvasRef.current?.setPointerCapture?.(e.pointerId);
    drawingRef.current = true;
    currentRef.current = {
      id: `${userId || "me"}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      tool,
      colour,
      size,
      points: [pointFromEvent(e)],
    };
  };

  const move = (e) => {
    if (!drawingRef.current || !currentRef.current) return;
    currentRef.current.points.push(pointFromEvent(e));
    redraw();
  };

  const end = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const stroke = currentRef.current;
    currentRef.current = null;
    if (!stroke || stroke.points.length < 2) {
      redraw();
      return;
    }
    strokesRef.current.push(stroke);
    channelRef.current?.send({ type: "broadcast", event: "stroke", payload: { stroke } });
    redraw();
  };

  /* ------------------------------ actions -------------------------------- */

  const undo = () => {
    // Only undo your own last stroke — pulling someone else's work is rude.
    const mine = [...strokesRef.current].reverse().find((s) => s.id.startsWith(userId || "me"));
    if (!mine) return;
    strokesRef.current = strokesRef.current.filter((s) => s.id !== mine.id);
    channelRef.current?.send({ type: "broadcast", event: "undo", payload: { strokeId: mine.id } });
    redraw();
  };

  const clear = () => {
    if (strokesRef.current.length && !window.confirm("Clear the whole board for everyone?")) return;
    strokesRef.current = [];
    channelRef.current?.send({ type: "broadcast", event: "clear", payload: {} });
    redraw();
  };

  const download = () => {
    const link = document.createElement("a");
    link.download = `elevate-whiteboard-${new Date().toISOString().slice(0, 10)}.png`;
    link.href = canvasRef.current.toDataURL("image/png");
    link.click();
  };

  return (
    <div className={cn("flex flex-col bg-ink-800 min-h-0", className)}>
      <div className="flex items-center gap-2 p-2.5 border-b border-ink-700 flex-wrap shrink-0">
        <ToolButton active={tool === "pen"} onClick={() => setTool("pen")} label="Pen">
          <Pencil size={15} />
        </ToolButton>
        <ToolButton active={tool === "eraser"} onClick={() => setTool("eraser")} label="Eraser">
          <Eraser size={15} />
        </ToolButton>

        <span className="w-px h-5 bg-ink-700 mx-0.5" />

        <div className="flex gap-1.5">
          {COLOURS.map((c) => (
            <button
              key={c}
              onClick={() => {
                setColour(c);
                setTool("pen");
              }}
              aria-label={`Colour ${c}`}
              className={cn(
                "size-6 rounded-full border-2 transition-transform",
                colour === c && tool === "pen" ? "border-white scale-110" : "border-transparent hover:scale-105",
              )}
              style={{ background: c }}
            />
          ))}
        </div>

        <span className="w-px h-5 bg-ink-700 mx-0.5" />

        <div className="flex gap-1">
          {SIZES.map((s) => (
            <button
              key={s}
              onClick={() => setSize(s)}
              aria-label={`Brush size ${s}`}
              className={cn(
                "size-7 rounded-md grid place-items-center transition-colors",
                size === s ? "bg-ink-700" : "hover:bg-ink-700/50",
              )}
            >
              <span className="rounded-full bg-white" style={{ width: s + 2, height: s + 2 }} />
            </button>
          ))}
        </div>

        <div className="ml-auto flex items-center gap-1.5">
          {peerCount > 0 && (
            <span className="text-[11px] text-emerald-400 font-semibold mr-1">
              {peerCount} other {peerCount === 1 ? "person" : "people"} here
            </span>
          )}
          <ToolButton onClick={undo} label="Undo my last stroke">
            <Undo2 size={15} />
          </ToolButton>
          <ToolButton onClick={download} label="Download as image">
            <Download size={15} />
          </ToolButton>
          <ToolButton onClick={clear} label="Clear board" danger>
            <Trash2 size={15} />
          </ToolButton>
        </div>
      </div>

      <div className="flex-1 min-h-0 p-3 grid place-items-center overflow-hidden">
        <canvas
          ref={canvasRef}
          width={BOARD_W}
          height={BOARD_H}
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={end}
          onPointerLeave={end}
          onPointerCancel={end}
          className="max-w-full max-h-full w-auto h-auto bg-white rounded-[var(--radius-md)] shadow-[var(--shadow-lg)] touch-none cursor-crosshair"
          style={{ aspectRatio: `${BOARD_W} / ${BOARD_H}` }}
        />
      </div>
    </div>
  );
}

function ToolButton({ active, danger, label, onClick, children }) {
  return (
    <button
      onClick={onClick}
      title={label}
      aria-label={label}
      className={cn(
        "size-8 rounded-md grid place-items-center transition-colors",
        active ? "bg-brand-600 text-white" : "text-ink-300 hover:bg-ink-700 hover:text-white",
        danger && "hover:bg-red-500/20 hover:text-red-400",
      )}
    >
      {children}
    </button>
  );
}
