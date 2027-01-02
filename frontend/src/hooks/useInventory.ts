import { useState, useCallback, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { InventoryItem } from "@/lib/inventory";
import { matchesFilters, type SearchFilters } from "@/lib/searchFilters";
import { formDataToDemoItem, getDemoItems, resetDemoItems, saveDemoItems } from "@/lib/demoInventory";
import { isSortKey, sortItems, totalValue, type SortKey } from "@/lib/insights";
import { useStoredState } from "@/hooks/useStoredState";
import { useAuth } from "@/contexts/AuthContext";

export function useInventory() {
  const queryClient = useQueryClient();
  const { isDemo, user } = useAuth();
  // Keyed by account, so signing in as someone else never shows the previous user's cached items.
  const inventoryQueryKey = useMemo(
    () => (isDemo ? ["items", "demo"] : ["items", "account", user?.email]),
    [isDemo, user?.email]
  );
  const [search, setSearch] = useState("");
  // Remembered, so the order survives opening an item and coming back.
  const [sort, setSort] = useStoredState<SortKey>("inventorySort", "added", isSortKey);
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  // Filters from the AI search, and the sentence they came from.
  const [aiSearch, setAiSearch] = useState<{ query: string; filters: SearchFilters } | null>(null);

  const { data: items = [], isLoading, isLoadingError, error, refetch } = useQuery<InventoryItem[]>({
    queryKey: inventoryQueryKey,
    queryFn: () => isDemo ? getDemoItems() : api.get<InventoryItem[]>("/items"),
    initialData: isDemo ? getDemoItems() : undefined,
  });

  // networkMode "always": when offline, fail with an error instead of waiting silently.
  const addMutation = useMutation({
    networkMode: "always",
    mutationFn: async (formData: FormData) => {
      if (!isDemo) return api.upload("/items", formData);
      const item = await formDataToDemoItem(formData);
      saveDemoItems([item, ...getDemoItems()]);
      return item;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: inventoryQueryKey }),
  });

  const updateMutation = useMutation({
    networkMode: "always",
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
    networkMode: "always",
    mutationFn: async (id: string) => {
      if (!isDemo) return api.del(`/items/${id}`);
      saveDemoItems(getDemoItems().filter((item) => item.id !== id));
    },
    onSuccess: (_result, id) => {
      queryClient.setQueryData<InventoryItem[]>(inventoryQueryKey, (old) => old?.filter((item) => item.id !== id));
      void queryClient.invalidateQueries({ queryKey: inventoryQueryKey });
    },
  });

  // Turns the sentence in the search box into filters. On success the box is
  // emptied, so the plain text search does not also try to match the sentence.
  const aiSearchMutation = useMutation({
    mutationFn: (query: string) => api.searchFilters(query, isDemo),
    onSuccess: (filters, query) => {
      setAiSearch({ query, filters });
      setSearch("");
      setCategoryFilter("All");
    },
  });

  const runAiSearch = useCallback(
    (query: string) => {
      if (query.trim()) aiSearchMutation.mutate(query.trim());
    },
    [aiSearchMutation]
  );

  const clearAiSearch = useCallback(() => {
    setAiSearch(null);
    aiSearchMutation.reset();
  }, [aiSearchMutation]);

  // These reject when the request fails, so callers can show the error.
  const add = useCallback(
    (formData: FormData) => addMutation.mutateAsync(formData),
    [addMutation]
  );

  const remove = useCallback(
    (id: string) => removeMutation.mutateAsync(id),
    [removeMutation]
  );

  const resetDemo = useCallback(() => {
    resetDemoItems();
    queryClient.setQueryData(inventoryQueryKey, getDemoItems());
    setSearch("");
    setCategoryFilter("All");
    setAiSearch(null);
  }, [inventoryQueryKey, queryClient]);

  const update = useCallback(
    (id: string, formData: FormData) => updateMutation.mutateAsync({ id, formData }),
    [updateMutation]
  );

  const filtered = useMemo(() => {
    const matching = items.filter((item) => {
      const matchesSearch =
        !search ||
        item.name.toLowerCase().includes(search.toLowerCase()) ||
        item.notes.toLowerCase().includes(search.toLowerCase()) ||
        item.location.toLowerCase().includes(search.toLowerCase());
      const matchesCategory = categoryFilter === "All" || item.category === categoryFilter;
      const matchesAi = !aiSearch || matchesFilters(item, aiSearch.filters);
      return matchesSearch && matchesCategory && matchesAi;
    });
    return sortItems(matching, sort);
  }, [items, search, categoryFilter, aiSearch, sort]);

  const categories = useMemo(() => {
    const cats = new Set(items.map((i) => i.category));
    return ["All", ...Array.from(cats).sort()];
  }, [items]);

  const stats = useMemo(() => {
    return {
      totalItems: items.length,
      categories: new Set(items.map((i) => i.category)).size,
      totalValue: totalValue(items),
    };
  }, [items]);

  return {
    items: filtered,
    allItems: items,
    isLoading,
    loadError: isLoadingError ? error : null,
    reload: () => void refetch(),
    search,
    setSearch,
    categoryFilter,
    setCategoryFilter,
    sort,
    setSort,
    aiSearch,
    runAiSearch,
    clearAiSearch,
    aiSearchPending: aiSearchMutation.isPending,
    aiSearchError: aiSearchMutation.error?.message ?? "",
    categories,
    stats,
    add,
    remove,
    resetDemo,
    update,
  };
}
