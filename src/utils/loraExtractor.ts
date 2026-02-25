export const extractLoras = (jsonStr: string, targetHighId?: string, targetLowId?: string): { high: string[], low: string[] } => {
  const result = { high: [] as string[], low: [] as string[] };
  if (!jsonStr || jsonStr === '{}') return result;
  try {
    const data = JSON.parse(jsonStr);
    const wanNodes: { id: number, node: any }[] = [];
    
    const processNode = (node: any, id: any) => {
      if (!node || typeof node !== 'object') return;
      const isWanLoraType = node.type === 'WanVideoLoraSelectMulti' || node.class_type === 'WanVideoLoraSelectMulti';
      if (isWanLoraType) {
        wanNodes.push({ id: parseInt(id) || 0, node });
      }
    };

    if (data && typeof data === 'object') {
        if (Array.isArray(data.nodes)) {
            data.nodes.forEach((node: any) => processNode(node, node.id));
        } else {
            Object.entries(data).forEach(([id, node]) => processNode(node, id));
        }
    }

    if (wanNodes.length === 0) return result;

    const getLorasFromNode = (node: any) => {
        const loras: string[] = [];
        const vals = node.widgets_values || [];
        if (Array.isArray(vals)) {
            vals.forEach(v => {
                if (typeof v === 'string' && v.toLowerCase() !== 'none' && (v.toLowerCase().endsWith('.safetensors') || v.toLowerCase().endsWith('.pt'))) {
                    loras.push(v);
                }
            });
        }
        const inputs = node.inputs || {};
        if (inputs && typeof inputs === 'object') {
            Object.values(inputs).forEach(v => {
                if (typeof v === 'string' && v.toLowerCase() !== 'none' && (v.toLowerCase().endsWith('.safetensors') || v.toLowerCase().endsWith('.pt'))) {
                    loras.push(v);
                }
            });
        }
        return Array.from(new Set(loras));
    };

    let highNode: any = null;
    let lowNode: any = null;

    const targetH = targetHighId || '1149';
    const targetL = targetLowId || '1148';

    if (targetH) {
        const found = wanNodes.find(n => String(n.id) === targetH);
        if (found) highNode = found.node;
    }
    if (targetL) {
        const found = wanNodes.find(n => String(n.id) === targetL);
        if (found) lowNode = found.node;
    }

    if (!highNode || !lowNode) {
        for (const { node } of wanNodes) {
            if (node === highNode || node === lowNode) continue;
            const loras = getLorasFromNode(node);
            const hasHigh = loras.some(l => l.toLowerCase().includes('high'));
            const hasLow = loras.some(l => l.toLowerCase().includes('low'));
            
            if (hasHigh && !highNode) highNode = node;
            else if (hasLow && !lowNode) lowNode = node;
        }
    }

    if (!highNode || !lowNode) {
        const sortedNodes = [...wanNodes].sort((a, b) => b.id - a.id);
        if (!highNode && sortedNodes.length > 0) {
            highNode = sortedNodes[0].node;
        }
        if (!lowNode && sortedNodes.length > 1) {
            lowNode = sortedNodes[sortedNodes.length - 1].node;
        } else if (!lowNode && sortedNodes.length === 1 && sortedNodes[0].node !== highNode) {
            lowNode = sortedNodes[0].node;
        }
    }

    if (highNode) result.high = getLorasFromNode(highNode);
    if (lowNode && lowNode !== highNode) result.low = getLorasFromNode(lowNode);
    
    return result;
  } catch (e) {
    return result;
  }
};
