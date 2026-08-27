import Layout from '../components/Layout';

export default function InfoPage({ title, intro, sections = [] }) {
  return (
    <Layout title={title}>
      <div className="page">

        {intro && <p className="muted" style={{ marginBottom: 20 }}>{intro}</p>}

        <div style={{ display: 'grid', gap: 18 }}>
          {sections.map((section) => (
            <div key={section.heading} style={{ background: '#fff', border: '1px solid #ece7f8', borderRadius: 16, padding: 18 }}>
              <h3 style={{ margin: '0 0 8px' }}>{section.heading}</h3>
              <p style={{ margin: 0, color: '#5e5a6d', lineHeight: 1.7 }}>{section.body}</p>
            </div>
          ))}
        </div>
      </div>
    </Layout>
  );
}
