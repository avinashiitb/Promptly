/**
 * DevScribe Promptly Terminal - LLM Parser
 * Converts stored promptly document payload into clean, structured LLM-readable format
 * matching the DevScribe Promptly specification.
 */

/**
 * Extracts groups array from various payload structures.
 * @param {*} rawPayload
 * @returns {Array<Object>} groups
 */
function extractData(rawPayload) {
  if (!rawPayload) return [];

  let data = rawPayload;
  if (typeof data === "string") {
    try {
      data = JSON.parse(data);
    } catch {
      return [];
    }
  }

  // DevScribe wrapper array: [ { type: "promptly", data: { groups: [...] } } ]
  if (Array.isArray(data)) {
    if (data.length > 0 && data[0]) {
      if (data[0].type === "promptly" && data[0].data && Array.isArray(data[0].data.groups)) {
        return data[0].data.groups;
      }
      if (data[0].groups && Array.isArray(data[0].groups)) {
        return data[0].groups;
      }
      if (data[0].items && Array.isArray(data[0].items)) {
        return data;
      }
    }
    return [];
  }

  if (data && typeof data === "object") {
    if (data.data && Array.isArray(data.data.groups)) {
      return data.data.groups;
    }
    if (Array.isArray(data.groups)) {
      return data.groups;
    }
  }

  return [];
}

/**
 * Cleans group items, ensuring consistent ids and types.
 * @param {Array<Object>} groups
 * @returns {Array<Object>}
 */
function cleanGroups(groups) {
  if (!Array.isArray(groups)) return [];

  return groups.map((g, gIdx) => {
    const groupId = g.id || `g${gIdx + 1}`;
    const title = (g.title || `Section ${gIdx + 1}`).trim();
    const items = Array.isArray(g.items) ? g.items : [];

    const cleanItems = items.map((item, iIdx) => {
      const type = item.type === "text" || item.type === "note" ? "text" : "cmd";
      if (type === "text") {
        return {
          id: item.id || `n${iIdx + 1}`,
          type: "text",
          text: (item.text || item.content || "").trim(),
        };
      }
      return {
        id: item.id || `s${iIdx + 1}`,
        type: "cmd",
        title: (item.title || "Command").trim(),
        cmd: (item.cmd || item.command || "").trim(),
      };
    });

    return {
      id: groupId,
      title,
      collapsed: Boolean(g.collapsed),
      items: cleanItems,
    };
  });
}

/**
 * Primary export: Converts stored promptly blocks into clean, structured LLM-readable JSON.
 * @param {string|Array|Object} documentPayload - Stored blocks from SQLite documents table
 * @returns {string} Formatted JSON matching Promptly specification
 */
function toLlmText(documentPayload) {
  const groups = extractData(documentPayload);
  if (!groups || groups.length === 0) {
    if (typeof documentPayload === "string" && documentPayload.trim()) {
      return documentPayload.trim();
    }
    return "";
  }

  const cleaned = cleanGroups(groups);
  const outputBlock = [
    {
      type: "promptly",
      data: {
        groups: cleaned,
        leftPaneWidth: 50,
        theme: "light-theme",
      },
    },
  ];

  return JSON.stringify(outputBlock, null, 2);
}

module.exports = {
  toLlmText,
  extractData,
  cleanGroups,
};
