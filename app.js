// app.js
const { useState, useEffect } = React;

// JSONBin helper
const getJsonBinConfig = () => {
  const cfg = window.JSONBIN_CONFIG || {};
  if (!cfg.BIN_ID || !cfg.API_KEY) {
    console.error("JSONBin config missing. Check config.js");
  }
  return cfg;
};

function DayPlanner() {
  const [selectedDay, setSelectedDay] = useState(1);
  const [plannerData, setPlannerData] = useState({});
  const [currentTask, setCurrentTask] = useState("");
  const [saveStatus, setSaveStatus] = useState("");
  const [showNotesPage, setShowNotesPage] = useState(false);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);

  // Load from JSONBin on mount
  useEffect(() => {
    loadDataFromJsonBin();
  }, []);

  const loadDataFromJsonBin = async () => {
    setLoading(true);
    const { BIN_ID, API_KEY } = getJsonBinConfig();
    if (!BIN_ID || !API_KEY) {
      setLoading(false);
      return;
    }

    try {
      const res = await fetch(`https://api.jsonbin.io/v3/b/${BIN_ID}`, {
        method: "GET",
        headers: {
          "X-Master-Key": API_KEY
        }
      });

      if (!res.ok) {
        throw new Error("Failed to load data");
      }

      const data = await res.json();
      const record = data.record || {};

      setPlannerData(record.plannerData || {});
      setNotes(record.notes || "");
      setSaveStatus("Loaded from JSONBin ✓");
      setTimeout(() => setSaveStatus(""), 2000);
    } catch (err) {
      console.error("Error loading from JSONBin:", err);
      setSaveStatus("Could not load data (using empty planner)");
      setTimeout(() => setSaveStatus(""), 2000);
    } finally {
      setLoading(false);
    }
  };

  const saveDataToJsonBin = async () => {
    const { BIN_ID, API_KEY } = getJsonBinConfig();
    if (!BIN_ID || !API_KEY) {
      setSaveStatus("JSONBin config missing in config.js");
      setTimeout(() => setSaveStatus(""), 3000);
      return;
    }

    try {
      setSaveStatus("Saving...");
      const body = {
        plannerData,
        notes
      };

      const res = await fetch(`https://api.jsonbin.io/v3/b/${BIN_ID}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "X-Master-Key": API_KEY
        },
        body: JSON.stringify(body)
      });

      if (!res.ok) {
        throw new Error("Save failed");
      }

      setSaveStatus("Saved successfully! ✓");
      setTimeout(() => setSaveStatus(""), 2000);
    } catch (err) {
      console.error("Save error:", err);
      setSaveStatus("Error saving data");
      setTimeout(() => setSaveStatus(""), 3000);
    }
  };

  const addTask = () => {
    if (!currentTask.trim()) return;

    const dayKey = `day${selectedDay}`;
    const tasks = plannerData[dayKey] || [];

    setPlannerData({
      ...plannerData,
      [dayKey]: [
        ...tasks,
        { id: Date.now(), text: currentTask, completed: false }
      ]
    });
    setCurrentTask("");
  };

  const toggleTask = (taskId) => {
    const dayKey = `day${selectedDay}`;
    const tasks = plannerData[dayKey] || [];

    setPlannerData({
      ...plannerData,
      [dayKey]: tasks.map((task) =>
        task.id === taskId
          ? { ...task, completed: !task.completed }
          : task
      )
    });
  };

  const deleteTask = (taskId) => {
    const dayKey = `day${selectedDay}`;
    const tasks = plannerData[dayKey] || [];

    setPlannerData({
      ...plannerData,
      [dayKey]: tasks.filter((task) => task.id !== taskId)
    });
  };

  const exportCurrentDay = () => {
    const dayKey = `day${selectedDay}`;
    const tasks = plannerData[dayKey] || [];

    let exportText = `Day ${selectedDay} Tasks\n`;
    exportText += `Date: ${new Date().toLocaleDateString()}\n`;
    exportText += `${"=".repeat(40)}\n\n`;

    if (tasks.length === 0) {
      exportText += "No tasks for this day.\n";
    } else {
      tasks.forEach((task, index) => {
        const status = task.completed ? "[✓]" : "[ ]";
        exportText += `${index + 1}. ${status} ${task.text}\n`;
      });
    }

    const blob = new Blob([exportText], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Day_${selectedDay}_Tasks.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const exportAll30Days = () => {
    let exportText = "30-Day Planner - Complete Export\n";
    exportText += `Export Date: ${new Date().toLocaleString()}\n`;
    exportText += `${"=".repeat(60)}\n\n`;

    for (let day = 1; day <= 30; day++) {
      const dayKey = `day${day}`;
      const tasks = plannerData[dayKey] || [];

      exportText += `DAY ${day}\n`;
      exportText += `${"-".repeat(40)}\n`;

      if (tasks.length === 0) {
        exportText += "No tasks\n\n";
      } else {
        tasks.forEach((task, index) => {
          const status = task.completed ? "[✓]" : "[ ]";
          exportText += `  ${index + 1}. ${status} ${task.text}\n`;
        });
        exportText += "\n";
      }
    }

    exportText += `\n${"=".repeat(60)}\n`;
    exportText += "6-MONTH PLAN NOTES\n";
    exportText += `${"=".repeat(60)}\n\n`;
    exportText += notes || "No notes added yet.\n";

    const blob = new Blob([exportText], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `30_Day_Planner_Complete.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const currentDayTasks = plannerData[`day${selectedDay}`] || [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-2 sm:p-4">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-lg shadow-xl p-3 sm:p-6 mb-4 sm:mb-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-0 mb-4 sm:mb-6">
            <div className="flex items-center gap-2 sm:gap-3">
              {/* Replacing lucide icon with simple emoji */}
              <span className="text-2xl">📅</span>
              <h1 className="text-xl sm:text-3xl font-bold text-gray-800">
                30-Day Planner
              </h1>
            </div>
            <div className="flex flex-wrap gap-2 w-full sm:w-auto">
              <button
                onClick={exportAll30Days}
                className="flex items-center gap-2 bg-green-600 text-white px-3 py-2 text-sm sm:text-base rounded-lg hover:bg-green-700 transition flex-1 sm:flex-initial justify-center"
              >
                ⬇️
                <span className="hidden sm:inline">Export All 30 Days</span>
                <span className="sm:hidden">Export All</span>
              </button>
              <button
                onClick={() => setShowNotesPage(!showNotesPage)}
                className="flex items-center gap-2 bg-purple-600 text-white px-3 py-2 text-sm sm:text-base rounded-lg hover:bg-purple-700 transition flex-1 sm:flex-initial justify-center"
              >
                {showNotesPage ? "Back" : "6M Notes"}
              </button>
              <button
                onClick={saveDataToJsonBin}
                className="flex items-center gap-2 bg-indigo-600 text-white px-3 py-2 text-sm sm:text-base rounded-lg hover:bg-indigo-700 transition flex-1 sm:flex-initial justify-center"
              >
                💾
                Save
              </button>
            </div>
          </div>

          {saveStatus && (
            <div className="mb-4 p-3 bg-green-100 text-green-700 rounded-lg text-center">
              {saveStatus}
            </div>
          )}

          {loading && (
            <div className="mb-4 p-3 bg-blue-50 text-blue-700 rounded-lg text-center text-sm">
              Loading from JSONBin...
            </div>
          )}

          {!showNotesPage && (
            <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5 sm:gap-2 mb-4 sm:mb-6">
              {[...Array(30)].map((_, i) => {
                const day = i + 1;
                const hasTasks = (plannerData[`day${day}`] || []).length > 0;
                return (
                  <button
                    key={day}
                    onClick={() => setSelectedDay(day)}
                    className={`p-2 sm:p-3 rounded-lg font-semibold transition text-sm sm:text-base ${
                      selectedDay === day
                        ? "bg-indigo-600 text-white"
                        : hasTasks
                        ? "bg-indigo-100 text-indigo-700 hover:bg-indigo-200"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {showNotesPage ? (
          <div className="bg-white rounded-lg shadow-xl p-3 sm:p-6">
            <h2 className="text-xl sm:text-2xl font-bold text-gray-800 mb-3 sm:mb-4">
              6-Month Plan Notes
            </h2>
            <p className="text-sm sm:text-base text-gray-600 mb-3 sm:mb-4">
              Use this space to write your long-term goals, reflections, and
              plans for the next 6 months.
            </p>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Write your 6-month plan notes here..."
              className="w-full h-64 sm:h-96 px-3 sm:px-4 py-2 sm:py-3 text-sm sm:text-base border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
            />
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-xl p-3 sm:p-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-0 mb-3 sm:mb-4">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-800">
                Day {selectedDay} Tasks
              </h2>
              <button
                onClick={exportCurrentDay}
                className="flex items-center gap-2 bg-green-600 text-white px-3 sm:px-4 py-2 text-sm sm:text-base rounded-lg hover:bg-green-700 transition w-full sm:w-auto justify-center"
              >
                ⬇️
                Export Day {selectedDay}
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 mb-4 sm:mb-6">
              <input
                type="text"
                value={currentTask}
                onChange={(e) => setCurrentTask(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addTask()}
                placeholder="Add a new task..."
                className="flex-1 px-3 sm:px-4 py-2 text-sm sm:text-base border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                onClick={addTask}
                className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition justify-center"
              >
                ➕
                Add
              </button>
            </div>

            <div className="space-y-2">
              {currentDayTasks.length === 0 ? (
                <p className="text-gray-400 text-center py-8 text-sm sm:text-base">
                  No tasks yet. Add one above!
                </p>
              ) : (
                currentDayTasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex items-center gap-2 sm:gap-3 p-2 sm:p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition"
                  >
                    <input
                      type="checkbox"
                      checked={task.completed}
                      onChange={() => toggleTask(task.id)}
                      className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-600 rounded focus:ring-2 focus:ring-indigo-500 flex-shrink-0"
                    />
                    <span
                      className={`flex-1 text-sm sm:text-base break-words ${
                        task.completed
                          ? "line-through text-gray-400"
                          : "text-gray-700"
                      }`}
                    >
                      {task.text}
                    </span>
                    <button
                      onClick={() => deleteTask(task.id)}
                      className="text-red-500 hover:text-red-700 transition flex-shrink-0"
                    >
                      🗑️
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Mount React app
const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<DayPlanner />);
