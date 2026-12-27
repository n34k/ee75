import { initBotId } from "botid/client/core";

// Server actions post to the page they're called from. Any page that calls one
// guarded by checkBotId() must match here, or every visitor is treated as a bot.
initBotId({ protect: [{ path: "/invite/*", method: "POST" }] });
