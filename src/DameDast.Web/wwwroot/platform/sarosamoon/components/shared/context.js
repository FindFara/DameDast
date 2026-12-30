import { taskEntries } from "../../../../notebook.js";

export function productivityContext(c) {
  c={...c,records:c.records.filter(row=>!row.deleted)};
  const kind = name => c.records.filter(row => row.kind === name);
  const tasks = taskEntries(c.records, c.now).map(row => ({ data: row }));
  const done = row => row.data.done;
  const date = row => row.data.date;
  const due = tasks.filter(row => date(row) && date(row) <= c.today);
  const current = due.filter(row => date(row) === c.today);
  const completed = current.filter(done).length;
return {kind,tasks,done,date,due,current,completed};
}
