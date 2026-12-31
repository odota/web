// a hero matches on any part of its name, or on the start of one of the short
// names the game's own hero search takes, like "sf" or "wr"
const matchesSearch = (
  hero: { localized_name: string; aliases?: string[] },
  searchValue: string,
) => {
  const query = searchValue.toLowerCase();
  return (
    hero.localized_name.toLowerCase().includes(query) ||
    (hero.aliases || []).some((alias) => alias.toLowerCase().startsWith(query))
  );
};

export default matchesSearch;
