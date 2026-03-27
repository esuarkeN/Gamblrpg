import { useEffect, useMemo, useState } from "react";
import type { KeyboardEvent } from "react";
import { postNpcChat, type NpcChatHistoryEntry } from "../../lib/npcChatApi";

interface NpcDefinition {
  npcId: string;
  npcName: string;
  npcRole?: string;
}

export interface NpcChatPanelProps {
  locationId: string;
  locationName: string;
  locationFlavor?: string;
  runSummary?: string;
  npcs: NpcDefinition[];
  onInteraction?: (npcId: string, message: string) => void;
}

type ChatMessage = {
  speaker: string;
  text: string;
};

type PendingExchange = {
  npcId: string;
  message: string;
};

function createNpcRecord<T>(
  npcs: NpcDefinition[],
  factory: (npc: NpcDefinition) => T,
): Record<string, T> {
  return npcs.reduce<Record<string, T>>((acc, npc) => {
    acc[npc.npcId] = factory(npc);
    return acc;
  }, {});
}

function buildQuickPrompts(
  locationName: string,
  npcName: string,
  npcRole?: string,
  runSummary?: string,
) {
  const roleLine = npcRole ? `As ${npcRole.toLowerCase()}, what do you see?` : `What do you know that I don't?`;
  const summaryPrompt = runSummary
    ? "How does this fit the run so far?"
    : `What is the most important thing to know about ${locationName}?`;

  return [
    `What is happening around ${locationName}?`,
    roleLine,
    summaryPrompt,
    `What would you have me do next, ${npcName}?`,
  ];
}

export function NpcChatPanel({
  locationId,
  locationName,
  locationFlavor,
  runSummary,
  npcs,
  onInteraction,
}: NpcChatPanelProps) {
  const [selectedNpcId, setSelectedNpcId] = useState(npcs[0]?.npcId ?? "");
  const [drafts, setDrafts] = useState<Record<string, string>>(() =>
    createNpcRecord(npcs, () => ""),
  );
  const [history, setHistory] = useState<Record<string, ChatMessage[]>>(() =>
    createNpcRecord(npcs, () => []),
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingExchange, setPendingExchange] = useState<PendingExchange | null>(null);

  useEffect(() => {
    if (npcs.length === 0) {
      setSelectedNpcId("");
      return;
    }

    setSelectedNpcId((current) =>
      npcs.some((npc) => npc.npcId === current) ? current : npcs[0].npcId,
    );

    setHistory((current) => {
      let changed = false;
      const next = { ...current };

      for (const npc of npcs) {
        if (next[npc.npcId] === undefined) {
          next[npc.npcId] = [];
          changed = true;
        }
      }

      return changed ? next : current;
    });

    setDrafts((current) => {
      let changed = false;
      const next = { ...current };

      for (const npc of npcs) {
        if (next[npc.npcId] === undefined) {
          next[npc.npcId] = "";
          changed = true;
        }
      }

      return changed ? next : current;
    });
  }, [npcs]);

  const selectedNpc = useMemo(
    () => npcs.find((npc) => npc.npcId === selectedNpcId) ?? npcs[0],
    [npcs, selectedNpcId],
  );

  const activeNpcId = selectedNpc?.npcId ?? "";
  const messages = activeNpcId ? history[activeNpcId] ?? [] : [];
  const draft = activeNpcId ? drafts[activeNpcId] ?? "" : "";
  const pendingForActiveNpc = pendingExchange?.npcId === activeNpcId ? pendingExchange : null;
  const quickPrompts = useMemo(
    () => buildQuickPrompts(locationName, selectedNpc?.npcName ?? "the NPC", selectedNpc?.npcRole, runSummary),
    [locationName, runSummary, selectedNpc?.npcName, selectedNpc?.npcRole],
  );

  let latestNpcReply: string | null = null;
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    if (messages[index].speaker !== "You") {
      latestNpcReply = messages[index].text;
      break;
    }
  }

  const sendMessage = async () => {
    if (!selectedNpc || !draft.trim() || loading) {
      return;
    }
    const messageText = draft.trim();
    const npcId = selectedNpc.npcId;
    const npcName = selectedNpc.npcName;
    const npcRole = selectedNpc.npcRole;
    const newHistoryEntry: ChatMessage = { speaker: "You", text: messageText };
    const currentNpcHistory = history[npcId] ?? [];
    const updatedHistory = [...currentNpcHistory, newHistoryEntry];
    setHistory((prev) => ({
      ...prev,
      [npcId]: updatedHistory,
    }));
    setDrafts((prev) => ({
      ...prev,
      [npcId]: "",
    }));
    setPendingExchange({
      npcId,
      message: messageText,
    });
    setLoading(true);
    setError(null);
    try {
      const payload = {
        locationId,
        locationName,
        locationFlavor,
        npcId,
        npcName,
        npcRole,
        message: messageText,
        history: updatedHistory.map<NpcChatHistoryEntry>((entry) => ({
          speaker: entry.speaker,
          message: entry.text,
        })),
        runSummary,
      };
      const response = await postNpcChat(payload);
      setHistory((prev) => ({
        ...prev,
        [npcId]: [...(prev[npcId] ?? []), { speaker: npcName, text: response.reply }],
      }));
      onInteraction?.(npcId, response.reply);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to reach NPC right now.";
      setError(message);
    } finally {
      setLoading(false);
      setPendingExchange(null);
    }
  };

  if (!selectedNpc) {
    return (
      <section className="panel">
        <div className="panel-header">
          <h2>NPC Chat</h2>
          <p>No NPCs are nearby to talk to.</p>
        </div>
      </section>
    );
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendMessage();
    }
  };

  return (
    <section className="panel npc-chat-panel npc-chat-encounter-panel">
      <div className="panel-header">
        <p className="section-kicker">Encounter Board</p>
        <h2>{selectedNpc.npcName}</h2>
        <p>
          {selectedNpc.npcRole ?? "Local contact"} - {locationName}
        </p>
        <div className="npc-chat-status-row">
          <span className="npc-chat-status-pill">Location: {locationName}</span>
          <span className="npc-chat-status-pill">Lines: {messages.length + (pendingForActiveNpc ? 1 : 0)}</span>
          <span className="npc-chat-status-pill">{loading ? "Waiting on reply" : "Ready for your next line"}</span>
        </div>
      </div>

      {npcs.length > 1 && (
        <div className="button-row npc-chat-roster" role="tablist" aria-label="Nearby NPCs">
          {npcs.map((npc) => (
            <button
              key={npc.npcId}
              type="button"
              className={`btn ghost ${npc.npcId === selectedNpcId ? "active-overlay-tab" : ""}`}
              onClick={() => setSelectedNpcId(npc.npcId)}
              aria-pressed={npc.npcId === selectedNpcId}
            >
              {npc.npcName}
            </button>
          ))}
        </div>
      )}

      <div className="npc-chat-encounter-grid">
        <aside className="selection-box npc-chat-profile npc-chat-profile--player">
          <p className="section-kicker">Your Character</p>
          <h3>You</h3>
          <p>Write the line your character would actually speak.</p>
          <div className="npc-chat-card-copy">
            <p>
              <strong>Draft</strong>
            </p>
            <p>{draft || "No line drafted yet."}</p>
          </div>
          <p className="muted">Enter sends. Shift+Enter adds a new line.</p>
        </aside>

        <div className="selection-box npc-chat-transcript" role="log" aria-live="polite" aria-relevant="additions text">
          <div className="npc-chat-transcript-header">
            <p className="section-kicker">Conversation</p>
            <h3>Dialogue</h3>
            <p>
              {messages.length === 0
                ? `${selectedNpc.npcName} is waiting for your first move.`
                : "Read from top to bottom for the whole exchange."}
            </p>
          </div>
          <div className="npc-chat-thread">
            {messages.length === 0 && !pendingForActiveNpc ? (
              <p className="muted">Start with a question, an offer, or a threat.</p>
            ) : (
              messages.map((message, index) => {
                const isPlayer = message.speaker === "You";

                return (
                  <article
                    key={`${activeNpcId}-${index}-${message.speaker}`}
                    className={`npc-chat-line ${isPlayer ? "npc-chat-line--player" : "npc-chat-line--npc"}`}
                  >
                    <div className="npc-chat-line-meta">
                      <p className="npc-chat-speaker">{isPlayer ? "You" : selectedNpc.npcName}</p>
                      <p className="npc-chat-line-role">
                        {isPlayer ? "Player response" : selectedNpc.npcRole ?? "NPC reply"}
                      </p>
                    </div>
                    <p>{message.text}</p>
                  </article>
                );
              })
            )}

            {pendingForActiveNpc && (
              <article className="npc-chat-line npc-chat-line--pending">
                <div className="npc-chat-line-meta">
                  <p className="npc-chat-speaker">{selectedNpc.npcName}</p>
                  <p className="npc-chat-line-role">Thinking</p>
                </div>
                <p>{selectedNpc.npcName} is considering your words...</p>
                <p className="muted">{pendingForActiveNpc.message}</p>
              </article>
            )}
          </div>
        </div>

        <aside className="selection-box npc-chat-profile npc-chat-profile--npc">
          <p className="section-kicker">NPC</p>
          <h3>{selectedNpc.npcName}</h3>
          <p>{selectedNpc.npcRole ?? "Local contact"}</p>
          <div className="npc-chat-card-copy">
            <p>
              <strong>Scene notes</strong>
            </p>
            <p>{locationFlavor ?? "No extra notes."}</p>
          </div>
          {runSummary && (
            <div className="npc-chat-card-copy">
              <p>
                <strong>Run thread</strong>
              </p>
              <p>{runSummary}</p>
            </div>
          )}
          <div className="npc-chat-card-copy">
            <p>
              <strong>Last reply</strong>
            </p>
            <p>{latestNpcReply ?? "No answer yet."}</p>
          </div>
        </aside>
      </div>

      {error && (
        <div className="selection-box tone-disaster npc-chat-error">
          <p>{error}</p>
        </div>
      )}

      <div className="selection-box npc-chat-compose">
        <div className="npc-chat-compose-header">
          <p className="section-kicker">Quick replies</p>
          <div className="button-row npc-chat-quick-actions">
            {quickPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                className="btn ghost"
                onClick={() =>
                  setDrafts((prev) => ({
                    ...prev,
                    [activeNpcId]: prompt,
                  }))
                }
                disabled={loading || activeNpcId === ""}
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>

        <label className="npc-chat-input-group">
          <span className="section-kicker">Your response</span>
          <textarea
            placeholder={`Speak to ${selectedNpc.npcName}...`}
            value={draft}
            onChange={(event) =>
              setDrafts((prev) => ({
                ...prev,
                [activeNpcId]: event.target.value,
              }))
            }
            onKeyDown={handleKeyDown}
            className="npc-chat-input"
            rows={4}
            disabled={loading}
          />
        </label>

        <div className="button-row npc-chat-actions">
          <button
            type="button"
            className="btn ghost"
            onClick={() =>
              setDrafts((prev) => ({
                ...prev,
                [activeNpcId]: "",
              }))
            }
            disabled={loading || draft.trim() === ""}
          >
            Clear
          </button>
          <button
            type="button"
            className="btn primary"
            onClick={() => void sendMessage()}
            disabled={loading || draft.trim() === ""}
          >
            {loading ? "Listening..." : "Send Reply"}
          </button>
        </div>
      </div>
    </section>
  );
}
