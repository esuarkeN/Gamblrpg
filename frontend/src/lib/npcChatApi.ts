const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "/api";

export interface NpcChatHistoryEntry {
  speaker: string;
  message: string;
}

export interface NpcChatRequest {
  locationId: string;
  locationName: string;
  locationFlavor?: string;
  npcId: string;
  npcName: string;
  npcRole?: string;
  message: string;
  history?: NpcChatHistoryEntry[];
  runSummary?: string;
}

export interface NpcChatResponse {
  reply: string;
  npcId: string;
}

type ErrorResponse = {
  error?: string;
};

export async function postNpcChat(payload: NpcChatRequest): Promise<NpcChatResponse> {
  const response = await fetch(`${API_BASE_URL}/npc/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const detail = (await response.json().catch(() => null)) as ErrorResponse | null;
    const message = detail?.error
      ? detail.error
      : `NPC chat request failed with ${response.status}`;
    throw new Error(message);
  }

  return response.json();
}
