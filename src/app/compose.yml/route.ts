import { latestReleaseFile } from "@/lib/release-files";

export const dynamic = "force-dynamic";

/** The docker-compose.yml of the latest release. */
export function GET() {
  return latestReleaseFile("docker-compose.yml");
}
