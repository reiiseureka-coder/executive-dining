import { ArrowRight } from "lucide-react";
import type { Page } from "../types";
export default function About({
  onNavigate,
}: {
  onNavigate: (page: Page) => void;
}) {
  return (
    <div className="page-width about-page">
      <div className="page-heading">
        <h1>Executive Diningについて</h1>
      </div>
      <div className="about-copy">
        <section>
          <p>
            大事な会食のお店は、料理のおいしさだけでは決められません。誰と何を話すかによって、席のつくりや店内の静かさが気になります。相手を待たせずに会計を済ませられるかも気になるところです。そんなときに頼りになるのが、実際にそのお店を会食で使った人の声です。
          </p>
          <p>
            広告費で順位が変わったり、どんな人が書いたか分からなかったりすると、口コミを読んでも判断に迷います。Executive Diningでは、広告費で掲載順位を変えず、会食での体験が伝わる口コミを集めていきます。まずは名古屋のお店から始めます。
          </p>
        </section>
        <button className="primary-button" onClick={() => onNavigate("search")}>
          お店を探す
          <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}
