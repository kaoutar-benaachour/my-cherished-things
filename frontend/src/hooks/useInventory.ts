import { useState, useCallback, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { InventoryItem } from "@/lib/inventory";

export function useInventory() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");

  const { data: items = [], isLoading } = useQuery<InventoryItem[]>({
    queryKey: ["items"],
    queryFn: () => api.get("/items"),
  });

  const addMutation = useMutation({
    mutationFn: (formData: FormData) => api.upload("/items", formData),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["items"] }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, formData }: { id: string; formData: FormData }) =>
      api.upload(`/items/${id}`, formData, "PUT"),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["items"] }),
  });

  const removeMutation = useMutation({
    mutationFn: (id: string) => api.del(`/items/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["items"] }),
  });

  const add = useCallback(
    (formData: FormData) => addMutation.mutate(formData),
    [addMutation]
  );

  const remove = useCallback(
    (id: string) => removeMutation.mutate(id),
    [removeMutation]
  );

  const update = useCallback(
    (id: string, formData: FormData) => updateMutation.mutate({ id, formData }),
    [updateMutation]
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
      categories: new Set(items.map((i) => i.category)).size,
    };
  }, [items]);

  return {
    items: filtered,
    allItems: items,
    isLoading,
    search,
    setSearch,
    categoryFilter,
    setCategoryFilter,
    categories,
    stats,
    add,
    remove,
    update,
  };
}
