#!/usr/bin/env node

/**
 * Script to parse CSV data from Excel and update region.json channels.
 *
 * CSV columns (semicolon-separated):
 * 0: Муниципальное образование/ведомство (district name)
 * 1: Никнейм канала в МАХ (name or link)
 * 2: Организация (owner)
 * 3: ИНН
 * 4: КПП
 * 5: Type (ОМСУ/СМИ/ЦИО)
 * 6: Ссылка на канал (link)
 */

const fs = require("fs");
const path = require("path");

// District mapping from districts.json
const districtsData = JSON.parse(
  fs.readFileSync(path.join(__dirname, "../static/districts.json"), "utf8"),
);

const districtMap = {};
for (const district of districtsData.districts) {
  districtMap[district.name.toLowerCase()] = district.id;
}

// Additional mappings for abbreviations and variations
// Strictly based on districts.json
const districtAliases = {
  // 1
  балашиха: 1,
  // 2
  богородский: 2,
  "богородский округ": 2,
  // 3
  бронницы: 3,
  // 4
  власиха: 4,
  // 5
  волоколамский: 5,
  волоколамское: 5,
  // 6
  воскресенск: 6,
  // 7
  восход: 7,
  // 8
  дзержинский: 8,
  // 9
  дмитровский: 9,
  дмитровское: 9,
  // 10
  долгопрудный: 10,
  // 11
  домодедово: 11,
  // 12
  дубна: 12,
  // 13
  егорьевск: 13,
  // 14
  жуковский: 14,
  // 15
  зарайск: 15,
  // 16
  "звездный городок": 16,
  // 17
  истра: 17,
  // 18
  кашира: 18,
  // 19
  клин: 19,
  // 20
  коломна: 20,
  // 21
  королёв: 21,
  "королёв г.о.": 21,
  // 22
  котельники: 22,
  // 23
  красногорск: 23,
  // 24
  краснознаменск: 24,
  // 25
  ленинский: 25,
  // 26
  лобня: 26,
  // 27
  лотошино: 27,
  // 28
  "лосино-петровский": 28,
  // 29
  луховицы: 29,
  // 30
  лыткарино: 30,
  // 31
  люберцы: 31,
  // 32
  можайский: 32,
  // 33
  молодежный: 33,
  молодёжный: 33,
  // 34
  мытищи: 34,
  // 35
  "наро-фоминский": 35,
  // 36
  одинцовский: 36,
  // 37
  "павловский посад": 37,
  "павлово-посадский": 37,
  // 38
  подольск: 38,
  // 39
  пушкинский: 39,
  // 40
  раменский: 40,
  // 41
  реутов: 41,
  // 42
  рузский: 42,
  "рузский округ": 42,
  // 43
  "серебряные пруды": 43,
  // 44
  "сергиево-посадский": 44,
  // 45
  серпухов: 45,
  // 46
  солнечногорск: 46,
  "солнечногорск г.о.": 46,
  // 47
  ступино: 47,
  // 48
  талдомский: 48,
  // 49
  фрязино: 49,
  // 50
  химки: 50,
  // 51
  черноголовка: 51,
  // 52
  чехов: 52,
  // 53
  щёлково: 53,
  щелково: 53,
  // 54
  шатура: 54,
  // 55
  шаховская: 55,
  // 56
  электросталь: 56,
  // 57
  электрогорск: 57,
  // 58
  "орехово-зуевский": 58,
  "орехово-зуевское": 58,
  // Federal (no district_id)
  "московская область": undefined,
};

function getDistrictId(districtName) {
  if (!districtName || districtName.trim() === "") return undefined;

  const normalized = districtName.trim().toLowerCase();

  // Check direct match in aliases
  if (districtAliases[normalized] !== undefined) {
    return districtAliases[normalized];
  }

  // Check if any alias key is contained in the district name
  for (const [alias, id] of Object.entries(districtAliases)) {
    if (normalized.includes(alias) || alias.includes(normalized)) {
      return id;
    }
  }

  // Check in districts.json
  if (districtMap[normalized] !== undefined) {
    return districtMap[normalized];
  }

  // Try partial match with districts
  for (const district of districtsData.districts) {
    if (
      normalized.includes(district.name.toLowerCase()) ||
      district.name.toLowerCase().includes(normalized)
    ) {
      return district.id;
    }
  }

  console.warn(`Could not map district: "${districtName}"`);
  return undefined;
}

function generateId(name, link) {
  // Generate a slug from the name
  let slug = name
    .toLowerCase()
    // Remove special characters and replace with hyphens
    .replace(/[^\w\sа-яё-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .trim("-");

  // If we have a link with an ID, try to use it
  if (link) {
    const idMatch = link.match(/id(\d+)/);
    if (idMatch) {
      return `channel-${idMatch[1]}`;
    }

    // Try to extract from max.ru/xxx pattern
    const linkMatch = link.match(/max\.ru\/([^/?_]+)/);
    if (linkMatch && linkMatch[1]) {
      const linkId = linkMatch[1];
      // If it's a join link, use a hash of the name
      if (linkId.startsWith("join/")) {
        return `channel-${slug.substring(0, 20)}`;
      }
      return `channel-${linkId}`;
    }
  }

  return `channel-${slug}`;
}

function generateTags(name, owner, type) {
  const tags = [];
  const lowerName = name.toLowerCase();
  const lowerOwner = owner.toLowerCase();

  // Type-based tags
  if (type === "ОМСУ") {
    tags.push("омсу");
    tags.push("администрация");
  } else if (type === "СМИ") {
    tags.push("сми");
    tags.push("новости");
  } else if (type === "ЦИО") {
    tags.push("цио");
    tags.push("ведомство");
  }

  // Content-based tags
  if (lowerName.includes("новост") || lowerOwner.includes("новост")) {
    if (!tags.includes("новости")) tags.push("новости");
  }
  if (lowerName.includes("глав") || lowerOwner.includes("глав")) {
    tags.push("глава");
  }
  if (lowerName.includes("благоустр") || lowerOwner.includes("благоустр")) {
    tags.push("благоустройство");
  }
  if (lowerName.includes("спорт") || lowerOwner.includes("спорт")) {
    tags.push("спорт");
  }
  if (lowerName.includes("культу") || lowerOwner.includes("культу")) {
    tags.push("культура");
  }
  if (lowerName.includes("образов") || lowerOwner.includes("образов")) {
    tags.push("образование");
  }
  if (
    lowerName.includes("здравоохран") ||
    lowerOwner.includes("здравоохран") ||
    lowerName.includes("доктор") ||
    lowerOwner.includes("доктор")
  ) {
    tags.push("здравоохранение");
  }
  if (lowerName.includes("транспор") || lowerOwner.includes("транспор")) {
    tags.push("транспорт");
  }
  if (
    lowerName.includes("жилищ") ||
    lowerOwner.includes("жилищ") ||
    lowerName.includes("жкх") ||
    lowerOwner.includes("жкх")
  ) {
    tags.push("жкх");
  }
  if (lowerName.includes("молод") || lowerOwner.includes("молод")) {
    tags.push("молодёжь");
  }
  if (
    lowerName.includes("телеканал") ||
    lowerName.includes("тв") ||
    lowerName.includes("теле")
  ) {
    tags.push("телеканал");
  }
  if (lowerName.includes("радио")) {
    tags.push("радио");
  }

  return tags.length > 0 ? tags : ["новости"];
}

function extractName(rowName, rowLink) {
  // If rowName looks like a URL, extract the display name from rowLink or use a default
  if (rowName && rowName.startsWith("http")) {
    // The name column contains a URL, we need to use the link column
    return null; // Will be handled below
  }
  return rowName;
}

function parseCSV(csvText) {
  const lines = csvText.split("\n");
  const channels = [];
  const seenIds = new Set();

  // Skip header lines (first 2 lines are headers)
  for (let i = 2; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    // Split by semicolon
    const columns = line.split(";");

    // Map columns
    const districtName = columns[0]?.trim();
    const nickName = columns[1]?.trim();
    const organization = columns[2]?.trim();
    // columns[3] = ИНН, columns[4] = КПП
    const type = columns[5]?.trim(); // ОМСУ/СМИ/ЦИО
    const link = columns[6]?.trim();

    // Skip if no meaningful data
    if (!districtName && !organization) continue;
    if (!link && !nickName) continue;

    // Determine the channel name
    let name = nickName;
    let finalLink = link;

    // If nickName is a URL, use the link as the name source
    if (nickName && nickName.startsWith("http")) {
      // Use organization as name if nickName is a URL
      name = organization || "Канал";
      finalLink = link || nickName;
    }

    // Skip if no name
    if (!name || name.trim() === "") continue;
    name = name.trim();

    // Skip federal channels (Московская область) - they don't have district_id
    // but they still need to be added as channels

    // Generate ID
    let id = generateId(name, finalLink);

    // Ensure unique ID
    let originalId = id;
    let counter = 1;
    while (seenIds.has(id)) {
      id = `${originalId}-${counter}`;
      counter++;
    }
    seenIds.add(id);

    // Get district ID
    const districtId = getDistrictId(districtName);

    // Generate tags
    const tags = generateTags(name, organization, type);

    const channel = {
      id,
      name,
      description: "",
      icon: "",
      type: "chatbot",
      owner: organization || "Не указано",
      link: finalLink || "",
      tags,
    };

    if (districtId !== undefined) {
      channel.district_id = districtId;
    }

    channels.push(channel);
  }

  return channels;
}

function main() {
  // Read CSV data from file or stdin
  const csvPath = path.join(__dirname, "../max_channels.csv");

  if (!fs.existsSync(csvPath)) {
    console.error("CSV file not found:", csvPath);
    console.log("Please save the CSV data to:", csvPath);
    process.exit(1);
  }

  const csvData = fs.readFileSync(csvPath, "utf8");
  const newChannels = parseCSV(csvData);

  console.log(`Parsed ${newChannels.length} channels from CSV`);

  // Read existing region.json
  const regionPath = path.join(__dirname, "../static/region.json");
  const regionData = JSON.parse(fs.readFileSync(regionPath, "utf8"));

  // Replace all channels
  regionData.channels = newChannels;

  // Write updated region.json
  fs.writeFileSync(
    regionPath,
    JSON.stringify(regionData, null, 2) + "\n",
    "utf8",
  );

  console.log(`Updated region.json with ${newChannels.length} channels`);

  // Print summary by type
  const typeCount = {};
  for (const ch of newChannels) {
    typeCount[ch.type] = (typeCount[ch.type] || 0) + 1;
  }
  console.log("Channels by type:", typeCount);

  // Print summary by district
  const districtCount = {};
  for (const ch of newChannels) {
    const dist = ch.district_id || "federal";
    districtCount[dist] = (districtCount[dist] || 0) + 1;
  }
  console.log("Channels by district:", districtCount);
}

main();
