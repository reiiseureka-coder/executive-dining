export default function Company() {
  return (
    <div className="page-width company-page">
      <div className="page-heading">
        <h1>会社概要</h1>
      </div>
      <table className="company-table">
        <tbody>
          <tr>
            <th scope="row">屋号</th>
            <td>Link with（リンクウィズ）</td>
          </tr>
          <tr>
            <th scope="row">所在地</th>
            <td>愛知県名古屋市</td>
          </tr>
          <tr>
            <th scope="row">事業内容</th>
            <td>インターネットサービスの企画と運営</td>
          </tr>
          <tr>
            <th scope="row">設立</th>
            <td>準備中（法人化の準備を進めています）</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
