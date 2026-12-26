import { useState, useCallback, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { InventoryItem } from "@/lib/inventory";
import { formDataToDemoItem, getDemoItems, resetDemoItems, saveDemoItems } from "@/lib/demoInventory";
import { useAuth } from "@/contexts/AuthContext";

export function useInventory() {
  const queryClient = useQueryClient();
  const { isDemo } = useAuth();
  const inventoryQueryKey = useMemo(() => ["items", isDemo ? "demo" : "account"], [isDemo]);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");

  const { data: items = [], isLoading } = useQuery<InventoryItem[]>({
    queryKey: inventoryQueryKey,
    queryFn: () => isDemo ? getDemoItems() : api.get<InventoryItem[]>("/items"),
    initialData: isDemo ? getDemoItems() : undefined,
  });

  const addMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      if (!isDemo) return api.upload("/items", formData);
      const item = await formDataToDemoItem(formData);
      saveDemoItems([item, ...getDemoItems()]);
      return item;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: inventoryQueryKey }),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, formData }: { id: string; formData: FormData }) => {
      if (!isDemo) return api.upload(`/items/${id}`, formData, "PUT");
      const items = getDemoItems();
      const previous = items.find((item) => item.id === id);
      if (!previous) return;
      const updated = await formDataToDemoItem(formData, previous);
      saveDemoItems(items.map((item) => item.id === id ? updated : item));
      return updated;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: inventoryQueryKey }),
  });

  const removeMutation = useMutation({
    mutationFn: (id: string) => {
      if (!isDemo) return api.del(`/items/${id}`);
      saveDemoItems(getDemoItems().filter((item) => item.id !== id));
      return Promise.resolve();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: inventoryQueryKey }),
  });

  const add = useCallback(
    (formData: FormData) => addMutation.mutate(formData),
    [addMutation]
  );

  const remove = useCallback(
    (id: string) => removeMutation.mutate(id),
    [removeMutation]
  );

  const resetDemo = useCallback(() => {
    resetDemoItems();
    queryClient.setQueryData(inventoryQueryKey, getDemoItems());
    setSearch("");
    setCategoryFilter("All");
  }, [inventoryQueryKey, queryClient]);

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
    resetDemo,
    update,
  };
}
