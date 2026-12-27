import "server-only";
import path from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { ErrorCode, McpError } from "@modelcontextprotocol/sdk/types.js";

const CALL_TIMEOUT_MS = 30_000;
const SERVER_ENTRY = "node_modules/@jinzcdev/leetcode-mcp-server/build/index.js";

/** LeetCode or the MCP server could not be reached, or answered with something unusable. */
export class LeetCodeUnavailableError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "LeetCodeUnavailableError";
  }
}

// Kept on globalThis so development reloads don't spawn a new server process each time.
const state = globalThis as unknown as { leetcodeMcp?: Promise<Client> };

function createTransport() {
  const url = process.env.LEETCODE_MCP_URL;
  if (url) {
    const token = process.env.LEETCODE_MCP_TOKEN;
    return new StreamableHTTPClientTransport(new URL(url), {
      requestInit: token ? { headers: { Authorization: `Bearer ${token}` } } : undefined,
    });
  }
  return new StdioClientTransport({
    command: process.execPath,
    args: [path.join(/* turbopackIgnore: true */ process.cwd(), SERVER_ENTRY), "--transport", "stdio", "--site", "global"],
    stderr: "ignore",
  });
}

function connect(): Promise<Client> {
  if (state.leetcodeMcp) return state.leetcodeMcp;

  const client = new Client({ name: "leetsquad", version: "0.1.0" });
  const connection = client.connect(createTransport()).then(() => client);
  const forget = () => {
    if (state.leetcodeMcp === connection) state.leetcodeMcp = undefined;
  };
  client.onclose = forget;
  connection.catch(forget);
  state.leetcodeMcp = connection;
  return connection;
}

/** Calls a LeetCode MCP tool and returns its parsed JSON payload. */
export async function callLeetCodeTool(name: string, args: Record<string, unknown>): Promise<unknown> {
  let text: string | undefined;
  let isError = false;

  // A second attempt covers a server process that died since the last call.
  for (let attempt = 1; ; attempt++) {
    let client: Client | undefined;
    try {
      client = await connect();
      const result = await client.callTool({ name, arguments: args }, undefined, { timeout: CALL_TIMEOUT_MS });
      const content = result.content as { type: string; text?: string }[];
      text = content.find((block) => block.type === "text")?.text;
      isError = result.isError === true;
      break;
    } catch (cause) {
      // A slow answer doesn't mean the connection is broken, and other calls may be using it.
      const timedOut = cause instanceof McpError && cause.code === ErrorCode.RequestTimeout;
      // Closing also clears the shared connection, so the next attempt starts a new one.
      if (!timedOut) await client?.close().catch(() => {});
      if (timedOut || attempt === 2) {
        throw new LeetCodeUnavailableError("The LeetCode MCP server did not respond.", { cause });
      }
    }
  }

  if (isError || text === undefined) {
    throw new LeetCodeUnavailableError(`LeetCode MCP tool ${name} failed: ${text ?? "empty response"}`);
  }
  try {
    return JSON.parse(text);
  } catch (cause) {
    throw new LeetCodeUnavailableError(`LeetCode MCP tool ${name} returned invalid JSON.`, { cause });
  }
}
