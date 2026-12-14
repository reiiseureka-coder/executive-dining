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
            大切なお客様との会食でお店を選ぶとき、口コミサイトを見ても、どのお店がいいのか分からない。星の数も、あまり当てにならないと感じていました。
          </p>
          <p>
            AIでもお店を探せるようになった今、私が一番信頼できると感じたのは「人からの紹介」でした。
          </p>
          <p>
            その「人からの紹介」をプラットフォームにしたのが、Executive Diningです。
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
