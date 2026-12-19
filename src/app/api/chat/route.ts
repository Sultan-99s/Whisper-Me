import { getClient, leave, lobby, poll, report, sendMessage, startSearch } from "@/lib/chat";

// Peer chat API. One POST endpoint with an "op" field; the browser polls it.
// Every operation identifies the visitor by the anonymous wm_chat cookie only.

export async function POST(request: Request) {
  let body: Record<string, unknown> = {};
  try {
    // sendBeacon (used when the tab closes) sends text, so parse the raw body.
    body = JSON.parse((await request.text()) || "{}");
  } catch {
    return Response.json({ error: "bad_request" }, { status: 400 });
  }
  const client = await getClient();

  switch (body.op) {
    case "lobby":
      return Response.json(await lobby(client));
    case "start":
      return Response.json(await startSearch(client));
    case "poll":
      return Response.json(await poll(client, Math.max(0, Math.floor(Number(body.after) || 0))));
    case "send":
      return Response.json(await sendMessage(client, String(body.text ?? "")));
    case "leave":
      await leave(client);
      return Response.json({ ok: true });
    case "report":
      return Response.json(await report(client, String(body.reason ?? ""), String(body.note ?? "")));
    default:
      return Response.json({ error: "bad_request" }, { status: 400 });
  }
}
