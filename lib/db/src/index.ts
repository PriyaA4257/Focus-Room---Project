import * as schema from "./schema";

// Simple in-memory storage
const store: Record<string, any[]> = {
  users: [
    {
      id: "user_system_host",
      username: "System",
      email: "system@focusroom.app",
      passwordHash: "xxx",
      avatar: null,
      theme: "default",
      studyGoalMinutes: 120,
      totalFocusMinutes: 500,
      currentStreak: 5,
      longestStreak: 10,
      createdAt: new Date(),
    }
  ],
  rooms: [
    {
      id: "deep-work-study",
      name: "Deep Work Study",
      description: "Dedicated deep work sessions for maximum productivity.",
      category: "general",
      isPrivate: false,
      passwordHash: null,
      maxParticipants: 50,
      background: "space",
      focusDuration: 50,
      breakDuration: 10,
      meetLink: "https://meet.google.com/abc-defg-hij",
      hostId: "user_system_host",
      timerState: { phase: "idle", isRunning: false, timeRemaining: 50 * 60, startedAt: null, pomodoroCount: 0 },
      createdAt: new Date(),
      updatedAt: new Date()
    },
    {
      id: "coderz",
      name: "Coderz",
      description: "Hack, code, and build together.",
      category: "coding",
      isPrivate: false,
      passwordHash: null,
      maxParticipants: 100,
      background: "neon",
      focusDuration: 25,
      breakDuration: 5,
      meetLink: null,
      hostId: "user_system_host",
      timerState: { phase: "idle", isRunning: false, timeRemaining: 25 * 60, startedAt: null, pomodoroCount: 0 },
      createdAt: new Date(),
      updatedAt: new Date()
    }
  ],
  room_participants: [
    { roomId: "deep-work-study", userId: "user_system_host", isHost: true, joinedAt: new Date() },
    { roomId: "coderz", userId: "user_system_host", isHost: true, joinedAt: new Date() }
  ],
  study_sessions: [],
};

const getTableName = (t: any): string => {
  if (t?.tableName) return t.tableName;
  if (!t) return "unknown";
  const syms = Object.getOwnPropertySymbols(t);
  const nameSym = syms.find(s => s.toString() === 'Symbol(drizzle:Name)');
  if (nameSym) return t[nameSym];
  return "unknown";
};

const evaluateCondition = (row: any, cond: any): boolean => {
  if (!cond) return true;
  try {
    const chunks = cond.queryChunks;
    if (!chunks) return true;
    
    // Very naive chunk parser for eq() and and()
    if (chunks.length >= 4 && chunks[2]?.value?.[0]?.includes('=')) {
       const key = chunks[1]?.name;
       const val = chunks[3]?.value;
       if (key) return row[key] === val;
    }
    
    // Support and() which wraps multiple conditions
    if (chunks.length > 5 && chunks[0]?.value?.[0] === '(') {
       // Naive: Just assume if it's complex, we only support specific lookups or we let it pass.
       // A smarter way would be checking all Params. But this is just a mock.
    }
  } catch {}
  return true; 
};

// Extremely naive left join evaluator
const doLeftJoin = (tableA: any[], tableB: any[], tableAName: string, tableBName: string, cond: any) => {
   // Our mock doesn't fully understand join ON clauses, so we guess based on common keys
   const result = [];
   for (const rowA of tableA) {
       let matched = false;
       for (const rowB of tableB) {
           // naive guess based on typical schema (e.g. hostId = id, or userId = id)
           if (rowB.id === rowA.hostId || rowB.id === rowA.userId || rowB.roomId === rowA.id) {
               result.push({ [tableAName]: rowA, [tableBName]: rowB });
               matched = true;
           }
       }
       if (!matched) {
           result.push({ [tableAName]: rowA, [tableBName]: null });
       }
   }
   return result;
}

const createQueryChain = (table: any) => {
  const tName = getTableName(table);
  const chain: any = {
    tableName: tName,
    conditions: [] as any[],
    joinData: null as any,
    where: (cond: any) => {
      chain.conditions.push(cond);
      return chain;
    },
    limit: () => chain,
    orderBy: () => chain,
    leftJoin: (joinTable: any, cond: any) => {
      chain.joinData = { table: joinTable, joinTableName: getTableName(joinTable), cond };
      return chain;
    },
    execute: () => {
      let data = store[tName] || [];
      if (chain.conditions.length > 0) {
        data = data.filter(row => chain.conditions.every((c: any) => evaluateCondition(row, c)));
      }
      if (chain.joinData) {
        const jName = chain.joinData.joinTableName;
        const jData = store[jName] || [];
        return Promise.resolve(doLeftJoin(data, jData, tName, jName, chain.joinData.cond));
      }
      return Promise.resolve(data);
    },
    then: (resolve: any) => chain.execute().then(resolve),
    catch: (reject: any) => Promise.resolve([]).catch(reject),
  };
  return chain;
};

// Mock Drizzle Implementation
export const db: any = {
  select: (fields?: any) => ({
    from: (table: any) => createQueryChain(table),
  }),
  insert: (table: any) => ({
    values: (data: any) => ({
      returning: () => {
        const tName = getTableName(table);
        if (!store[tName]) store[tName] = [];
        const record = Array.isArray(data) ? data[0] : data;
        const finalRecord = { ...record, createdAt: new Date() };
        store[tName].push(finalRecord);
        return Promise.resolve([finalRecord]);
      },
      execute: () => {
        const tName = getTableName(table);
        if (!store[tName]) store[tName] = [];
        const record = Array.isArray(data) ? data[0] : data;
        const finalRecord = { ...record, createdAt: new Date() };
        store[tName].push(finalRecord);
        return Promise.resolve([finalRecord]);
      }
    }),
  }),
  update: (table: any) => {
    const tName = getTableName(table);
    return {
      set: (data: any) => ({
        where: (cond: any) => ({
          returning: () => {
            const arr = store[tName] || [];
            let updated: any[] = [];
            for (let i=0; i<arr.length; i++) {
               if (evaluateCondition(arr[i], cond)) {
                  store[tName][i] = { ...arr[i], ...data };
                  updated.push(store[tName][i]);
               }
            }
            return Promise.resolve(updated);
          },
          execute: () => {
            const arr = store[tName] || [];
            for (let i=0; i<arr.length; i++) {
               if (evaluateCondition(arr[i], cond)) {
                  store[tName][i] = { ...arr[i], ...data };
               }
            }
            return Promise.resolve();
          }
        }),
      }),
    };
  },
  delete: (table: any) => {
    const tName = getTableName(table);
    return {
      where: (cond: any) => ({
         execute: () => {
            if (store[tName]) {
               store[tName] = store[tName].filter(row => !evaluateCondition(row, cond));
            }
            return Promise.resolve();
         },
         then: (resolve: any) => {
            if (store[tName]) {
               store[tName] = store[tName].filter(row => !evaluateCondition(row, cond));
            }
            return Promise.resolve().then(resolve);
         }
      })
    };
  },
};

// Re-export schema
export * from "./schema";
