export const programmingWidgetKeys=Object.freeze(['damedast.json-formatter','damedast.timestamp','damedast.uuid','damedast.jwt-decoder']);
export const widgetLibraryGroup=key=>programmingWidgetKeys.includes(key) ? 'programming' : 'general';
export const matchesWidgetLibrary=(key,label,group,query)=>widgetLibraryGroup(key)===group && label.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
