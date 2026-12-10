const Lead = require('../../models/Lead');

const DuplicateService = {
  async check(data) {
    const orConditions = [];
    if (data.mobile)     orConditions.push({ mobile: data.mobile, isDuplicate: false });
    if (data.email)      orConditions.push({ email: data.email,   isDuplicate: false });
    if (data.externalId) orConditions.push({ externalId: data.externalId });

    if (!orConditions.length) return { isDuplicate: false };

    const existing = await Lead.findOne({ $or: orConditions }).populate('assignedTo', 'name');
    if (!existing) return { isDuplicate: false };

    return {
      isDuplicate: true,
      matchedOn:   this._matchFields(data, existing),
      existingLead: existing,
    };
  },

  _matchFields(incoming, existing) {
    const fields = [];
    if (incoming.mobile && incoming.mobile === existing.mobile)         fields.push('mobile');
    if (incoming.email  && incoming.email  === existing.email)          fields.push('email');
    if (incoming.externalId && incoming.externalId === existing.externalId) fields.push('externalId');
    return fields;
  },

  async findAllDuplicates() {
    return Lead.aggregate([
      { $match: { isDuplicate: false } },
      { $group: {
          _id: { $toLower: '$mobile' },
          count: { $sum: 1 },
          leads: { $push: { id: '$_id', name: '$customerName', date: '$enquiryDate' } },
        }
      },
      { $match: { count: { $gt: 1 } } },
      { $sort: { count: -1 } },
    ]);
  },
};

module.exports = DuplicateService;
