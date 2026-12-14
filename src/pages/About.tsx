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
          <h2>会食のお店を探す</h2>
          <p>
            Executive Diningは、接待や商談などの会食に使うお店を探すための口コミサービスです。料理のほか、個室の仕切りや店内の静かさ、話のしやすさ、会計のしやすさ、予算、アクセスなど、会食で気になる点からお店を比べられます。
          </p>
          <p>名古屋からスタートし、現在は50店を掲載しています。</p>
        </section>
        <section>
          <h2>初期情報とメンバー口コミ</h2>
          <p>
            運営が掲載する「初期情報」は、公式サイトなどの公開情報をもとに、会食で気になる点をまとめたものです。外部サイトの口コミは転載せず、店舗ページに出典と確認日を表示します。
          </p>
          <p>
            初期情報はメンバー口コミと分けて表示し、お店の評価には反映しません。メンバー口コミが3件集まったお店では、初期情報の表示を終了します。広告費によって、お店の評価や掲載順位を変えることはありません。
          </p>
        </section>
        <section>
          <h2>口コミ投稿者の表示</h2>
          <p>
            口コミ投稿者はイニシャルで表示します。サービスの立ち上げに協力した投稿者には「初期メンバー」と表示します。
          </p>
        </section>
        <section>
          <h2>予約・空席確認について</h2>
          <p>
            このサービスでは予約や空席確認はできません。最新の価格や個室の条件などは、店舗に直接お問い合わせいただくか、公式サイトでご確認ください。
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
