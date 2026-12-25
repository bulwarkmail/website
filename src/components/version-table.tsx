import Link from "@/components/site-link";
import { BULWARK_FOR_OLDER_STALWART, STALWART_MIN, STALWART_UPGRADE_PATH } from "@/lib/version";

/**
 * Which Bulwark works with which Stalwart, as a two-column table. The docs
 * have the same list under Stalwart setup > Supported versions.
 */
export const STALWART_VERSIONS: [string, string][] = [
  ["0.16.5 or older", "Not supported"],
  ["0.16.6 to 1.0.2", `${BULWARK_FOR_OLDER_STALWART}, until the server is updated`],
  [`${STALWART_MIN} or newer`, "The current release"],
];

export function VersionTable() {
  return (
    <>
      <div className="bw-table-wrap" style={{ maxWidth: 520 }}>
        <table className="bw-table">
          <thead>
            <tr>
              <th scope="col">Stalwart</th>
              <th scope="col">Bulwark and Bulwark Lite</th>
            </tr>
          </thead>
          <tbody>
            {STALWART_VERSIONS.map(([stalwart, bulwark]) => (
              <tr key={stalwart}>
                <td>{stalwart}</td>
                <td>{bulwark}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        On an older server, read <Link href={STALWART_UPGRADE_PATH}>Upgrading to Stalwart 1.0</Link>.
      </p>
    </>
  );
}
