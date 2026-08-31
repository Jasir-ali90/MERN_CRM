import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search } from "lucide-react";

export default function GlobalSearch() {
  const [q, setQ] = useState("");
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (q.trim()) navigate(`/search?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <form className="global-search" onSubmit={handleSubmit}>
      <Search size={16} className="search-icon" />
      <input
        type="text"
        placeholder="Search contacts, leads, deals..."
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
    </form>
  );
}
