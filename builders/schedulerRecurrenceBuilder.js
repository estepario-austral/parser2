const build = (schedulerRecurrenceXML) => {
  const schedulerRecurrence = [];

  function getDayoftheWeek(Numberday) {
    const day = {
      1: "MONDAY",
      2: "TUESDAY",
      3: "WEDNESDAY",
      4: "THURSDAY",
      5: "FRIDAY",
      6: "SATURDAY",
      7: "SUNDAY",
    };
    return day[parseInt(Numberday)];
  }

  schedulerRecurrenceXML.forEach((recurrence) => {
    const result = {
      startTime: recurrence.DHORDESDE,
      dayOfWeek: getDayoftheWeek(recurrence.DHORDIA),
      endTime: recurrence.DHORHASTA,
    };
    schedulerRecurrence.push(result);
  });
  return schedulerRecurrence;
};

module.exports = {
  build,
};
