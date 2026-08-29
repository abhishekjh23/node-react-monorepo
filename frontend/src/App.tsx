import { Routes, Route } from "react-router-dom";
import NotesPage from "./pages/notes";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<NotesPage />} />
    </Routes>
  );
}
