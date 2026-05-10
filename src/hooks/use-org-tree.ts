"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { adminService } from "@/lib/services/admin";
import type { OrgNode, MoveOrgRequest } from "@/lib/types/admin";

function adjustNodeLevels(node: OrgNode, delta: number): OrgNode {
  return {
    ...node,
    level: node.level + delta,
    children: node.children.map((c) => adjustNodeLevels(c, delta)),
  };
}

function insertChild(tree: OrgNode[], parentId: string, child: OrgNode): OrgNode[] {
  return tree.map((node) => {
    if (node.id === parentId) {
      const delta = (node.level + 1) - child.level;
      return {
        ...node,
        children: [...node.children, adjustNodeLevels(child, delta)],
      };
    }
    if (node.children.length) {
      return { ...node, children: insertChild(node.children, parentId, child) };
    }
    return node;
  });
}

function updateNode(tree: OrgNode[], id: string, patch: Partial<OrgNode>): OrgNode[] {
  return tree.map((node) => {
    if (node.id === id) return { ...node, ...patch };
    if (node.children.length) return { ...node, children: updateNode(node.children, id, patch) };
    return node;
  });
}

function removeNodeById(tree: OrgNode[], id: string): OrgNode[] {
  return tree
    .filter((node) => node.id !== id)
    .map((node) => ({
      ...node,
      children: removeNodeById(node.children, id),
    }));
}

function findNode(tree: OrgNode[], id: string): OrgNode | null {
  for (const n of tree) {
    if (n.id === id) return n;
    const found = findNode(n.children, id);
    if (found) return found;
  }
  return null;
}

function reparentNode(tree: OrgNode[], nodeId: string, newParentId: string | null): OrgNode[] {
  const node = findNode(tree, nodeId);
  if (!node) return tree;

  const without = removeNodeById(tree, nodeId);

  if (newParentId === null) {
    const delta = 0 - node.level;
    return [...without, adjustNodeLevels(node, delta)];
  }

  return insertChild(without, newParentId, node);
}

export function useOrgTree() {
  return useQuery({
    queryKey: ["admin", "org-tree"],
    queryFn: adminService.getOrgTree,
  });
}

export function useCreateOrg() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: { name: string; code?: string; parentId?: string | null }) =>
      adminService.createOrg(data),
    onMutate: async (newOrg) => {
      await queryClient.cancelQueries({ queryKey: ["admin", "org-tree"] });
      const previous = queryClient.getQueryData<OrgNode[]>(["admin", "org-tree"]);

      const tempNode: OrgNode = {
        id: `temp-${Date.now()}`,
        name: newOrg.name,
        code: newOrg.code ?? null,
        level: 0,
        totalUsers: 0,
        totalDatasets: 0,
        children: [],
      };

      queryClient.setQueryData<OrgNode[]>(["admin", "org-tree"], (old) => {
        if (!old) return old;
        if (!newOrg.parentId) return [...old, tempNode];
        return insertChild(old, newOrg.parentId, tempNode);
      });

      return { previous };
    },
    onError: (_err, _newOrg, context) => {
      queryClient.setQueryData(["admin", "org-tree"], context?.previous);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "org-tree"] });
    },
  });
}

export function useUpdateOrg() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ ouId, data }: { ouId: string; data: { name: string; code?: string } }) =>
      adminService.updateOrg(ouId, data),
    onMutate: async ({ ouId, data }) => {
      await queryClient.cancelQueries({ queryKey: ["admin", "org-tree"] });
      const previous = queryClient.getQueryData<OrgNode[]>(["admin", "org-tree"]);

      queryClient.setQueryData<OrgNode[]>(["admin", "org-tree"], (old) =>
        updateNode(old ?? [], ouId, { name: data.name, code: data.code ?? null })
      );

      return { previous };
    },
    onError: (_err, _vars, context) => {
      queryClient.setQueryData(["admin", "org-tree"], context?.previous);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "org-tree"] });
    },
  });
}

export function useDeleteOrg() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (ouId: string) => adminService.deleteOrg(ouId),
    onMutate: async (ouId) => {
      await queryClient.cancelQueries({ queryKey: ["admin", "org-tree"] });
      const previous = queryClient.getQueryData<OrgNode[]>(["admin", "org-tree"]);

      queryClient.setQueryData<OrgNode[]>(["admin", "org-tree"], (old) =>
        removeNodeById(old ?? [], ouId)
      );

      return { previous };
    },
    onError: (_err, _ouId, context) => {
      queryClient.setQueryData(["admin", "org-tree"], context?.previous);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "org-tree"] });
    },
  });
}

export function useMoveOrg() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ ouId, data }: { ouId: string; data: MoveOrgRequest }) =>
      adminService.moveOrg(ouId, data),
    onMutate: async ({ ouId, data }) => {
      await queryClient.cancelQueries({ queryKey: ["admin", "org-tree"] });
      const previous = queryClient.getQueryData<OrgNode[]>(["admin", "org-tree"]);

      queryClient.setQueryData<OrgNode[]>(["admin", "org-tree"], (old) =>
        reparentNode(old ?? [], ouId, data.parentId)
      );

      return { previous };
    },
    onError: (_err, _vars, context) => {
      queryClient.setQueryData(["admin", "org-tree"], context?.previous);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "org-tree"] });
    },
  });
}

export function flattenOrgTree(nodes: OrgNode[]): { id: string; name: string; level: number }[] {
  const result: { id: string; name: string; level: number }[] = [];
  const walk = (list: OrgNode[]) => {
    for (const n of list) {
      result.push({ id: n.id, name: `${"\u00A0\u00A0".repeat(n.level)}${n.name}`, level: n.level });
      if (n.children) walk(n.children);
    }
  };
  walk(nodes);
  return result;
}

export function isDescendant(tree: OrgNode[], ancestorId: string, targetId: string): boolean {
  const ancestor = findNode(tree, ancestorId);
  if (!ancestor) return false;
  return !!findNode(ancestor.children, targetId);
}
