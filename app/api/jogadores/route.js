import { lerConfig } from "../../../lib/servidor";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(lerConfig().jogadores);
}
