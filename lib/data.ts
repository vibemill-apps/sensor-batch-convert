export const sensorFormats = {
  rosbag: {
    label: "ROS Bag (text dump)",
    parseLine: (line: string): Record<string, unknown> | null => {
      // simple mock: expects "timestamp, topic, data"
      const parts = line.split(",");
      if (parts.length < 3) throw new Error("not enough fields");
      return {
        timestamp: parseFloat(parts[0].trim()),
        topic: parts[1].trim(),
        value: parts.slice(2).join(",").trim(),
      };
    },
  },
  arduino_csv: {
    label: "Arduino CSV",
    parseLine: (line: string): Record<string, unknown> | null => {
      // expects "time, sensor1, sensor2"
      const parts = line.split(",");
      if (parts.length < 2) throw new Error("not enough fields");
      return {
        timestamp: parseFloat(parts[0].trim()),
        sensor1: parseFloat(parts[1].trim()),
        sensor2: parts[2] ? parseFloat(parts[2].trim()) : null,
      };
    },
  },
  jetson_log: {
    label: "Jetson Log",
    parseLine: (line: string): Record<string, unknown> | null => {
      // expects "[timestamp] sensor:value"
      const match = line.match(/^\[(\d+\.?\d*)\]\s*(\w+):(.+)$/);
      if (!match) throw new Error("malformed log line");
      return {
        timestamp: parseFloat(match[1]),
        sensor: match[2],
        value: match[3].trim(),
      };
    },
  },
};

export const conversionTargets = [
  {
    id: "json",
    label: "JSON",
    convert: (records: Record<string, unknown>[]): string => {
      return JSON.stringify(records, null, 2);
    },
  },
  {
    id: "hdf5",
    label: "HDF5 (simulated)",
    convert: (records: Record<string, unknown>[]): string => {
      // simulate hdf5-like output
      const headers = Object.keys(records[0] || {});
      const lines = records.map((r) => headers.map((h) => r[h] ?? "null").join("\t"));
      return `# HDF5 simulated export (tabular)\n${headers.join("\t")}\n${lines.join("\n")}`;
    },
  },
  {
    id: "parquet",
    label: "Parquet (simulated)",
    convert: (records: Record<string, unknown>[]): string => {
      // simulate arrow/parquet-like output
      const headers = Object.keys(records[0] || {});
      const lines = records.map((r) => headers.map((h) => r[h] ?? "null").join("|"));
      return `| ${headers.join(" | ")} |\n|${headers.map(() => "---").join("|")}|\n${lines.map((l) => `| ${l} |`).join("\n")}`;
    },
  },
];

export const sampleData: Record<string, string> = {
  rosbag: `1620000000.123, /camera/image, raw_data_1
1620000001.456, /lidar/scan, 12.3 45.6 78.9
1620000002.789, /imu/data, 0.01,-0.02,9.81`,
  arduino_csv: `1000, 23.5, 1013.2
2000, 23.6, 1013.1
3000, 23.4, 1013.3`,
  jetson_log: `[1620000000.123] temperature: 65.2
[1620000001.456] power: 12.4
[1620000002.789] memory: 45%`,
};
