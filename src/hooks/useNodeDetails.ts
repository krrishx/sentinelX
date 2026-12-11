import { useState, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchNodeDetails } from '../api/graph';
import { SuspectNodeDetails } from '../types/graph';

export function useNodeDetails() {
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const {
    data: nodeDetails,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery<SuspectNodeDetails>({
    queryKey: ['nodeDetails', selectedNodeId],
    queryFn: () => fetchNodeDetails(selectedNodeId!),
    enabled: Boolean(selectedNodeId),
  });

  const selectPersonNode = useCallback((nodeId: string) => {
    setSelectedNodeId(nodeId);
  }, []);

  const closeDrawer = useCallback(() => {
    setSelectedNodeId(null);
  }, []);

  return {
    selectedNodeId,
    nodeDetails,
    isLoading,
    isError,
    error,
    isOpen: Boolean(selectedNodeId),
    selectPersonNode,
    closeDrawer,
    refetchDetails: refetch,
  };
}
