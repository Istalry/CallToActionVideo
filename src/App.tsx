import { Layout } from './components/Layout';
import { Controls } from './features/editor/Controls';
import { CanvasPreview } from './features/editor/CanvasPreview';
import { UpdateNotice } from './features/updates/UpdateNotice';

function App() {
  return (
    <Layout notice={<UpdateNotice />}>
      <Controls />
      <CanvasPreview />
    </Layout>
  );
}

export default App;
