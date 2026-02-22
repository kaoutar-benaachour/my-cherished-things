import { useState, useCallback, useMemo } from "react";
import { getItems, addItem, deleteItem, updateItem, InventoryItem } from "@/lib/inventory";

export function useInventory() {
  const [items, setItems] = useState<InventoryItem[]>(getItems);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");

  const refresh = useCallback(() => setItems(getItems()), []);

  const add = useCallback(
    (item: Omit<InventoryItem, "id" | "createdAt">) => {
      addItem(item);
      refresh();
    },
    [refresh]
  );

  const remove = useCallback(
    (id: string) => {
      deleteItem(id);
      refresh();
    },
    [refresh]
  );

  const update = useCallback(
    (id: string, updates: Partial<Omit<InventoryItem, "id" | "createdAt">>) => {
      updateItem(id, updates);
      refresh();
    },
    [refresh]
  );

  const filtered = useMemo(() => {
    return items.filter((item) => {
      const matchesSearch =
        !search ||
        item.name.toLowerCase().includes(search.toLowerCase()) ||
        item.notes.toLowerCase().includes(search.toLowerCase()) ||
        item.location.toLowerCase().includes(search.toLowerCase());
      const matchesCategory = categoryFilter === "All" || item.category === categoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [items, search, categoryFilter]);

  const categories = useMemo(() => {
    const cats = new Set(items.map((i) => i.category));
    return ["All", ...Array.from(cats).sort()];
  }, [items]);

  const stats = useMemo(() => {
    return {
      totalItems: items.length,
      totalQuantity: items.reduce((sum, i) => sum + i.quantity, 0),
      categories: new Set(items.map((i) => i.category)).size,
    };
  }, [items]);

  return {
    items: filtered,
    allItems: items,
    search,
    setSearch,
    categoryFilter,
    setCategoryFilter,
    categories,
    stats,
    add,
    remove,
    update,
    refresh,
  };
}
