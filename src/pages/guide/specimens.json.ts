/* The agent patterns specimens as plain data, for the Worker
   (worker/index.js), from src/data/agent-specimens.ts at build time. */
import { specimens } from '../../data/agent-specimens';

export function GET() {
  return new Response(JSON.stringify(specimens), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}
