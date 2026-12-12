import { ArrowRight } from "lucide-react";
import type { Page } from "../types";
import SampleNotice from "../components/SampleNotice";
export default function About({
  onNavigate,
}: {
  onNavigate: (page: Page) => void;
}) {
  return (
    <div className="page-width about-page">
      <div className="page-heading">
        <h1>Executive Diningについて</h1>
        <p>会食のお店を選ぶときは、料理に加えて会話に適した場所かも考えます。</p>
      </div>
      <SampleNotice />
      <div className="about-copy">
        <section>
          <h2>会食のお店を選ぶ条件</h2>
          <p>
            会食ではおいしい料理と同じくらい、予算・個室・アクセスも大切です。Executive Diningは条件を整理しながら候補を探すためのサービスを目指しています。
          </p>
        </section>
        <section>
          <h2>利用できる機能</h2>
          <ul>
            <li>
              店名・エリア・料理からの検索と、個室・予算・時間帯の絞り込み
            </li>
            <li>
              候補の保存（このブラウザ内に保存。アカウント間の同期はありません）
            </li>
            <li>検索条件を含むURLの共有と、店舗詳細の閲覧</li>
            <li>保存した候補2〜3店の比較表と、そのURL共有</li>
            <li>
              口コミの下書き保存（このブラウザ内のみ。公開・送信はされません）
            </li>
          </ul>
        </section>
        <section>
          <h2>掲載情報と準備中の機能</h2>
          <p>
            名古屋の実店舗を掲載しています。店舗情報は公式サイトなどの公開情報をもとに運営が要約した「初期情報」で、出典と確認日を店舗ページに表示します。写真はイメージ写真の場合があり、店舗による掲載承認や提携を示すものではありません。
          </p>
          <p>
            メンバー口コミは、集まった店舗から順に表示します。口コミが3件集まった店舗では、運営の初期情報は表示されなくなります。広告費による掲載順位・評価の変更は行いません。空席の確認や予約の確定はできません。
          </p>
        </section>
        <section>
          <h2>予約前に確認すること</h2>
          <p>
            最新の価格やコース、個室の条件、アレルギー対応、キャンセル規定を公式サイトまたは店舗に直接ご確認ください。個室という表記だけで、防音性や機密性が保証されるものではありません。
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
