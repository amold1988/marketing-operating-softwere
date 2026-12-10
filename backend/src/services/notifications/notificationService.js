const Notification = require('../../models/Notification');

const NotificationService = {
  async create(data) {
    const notif = await Notification.create(data);
    // Emit via Socket.IO if available
    const app = require('../../app');
    const io   = app.get?.('io');
    if (io) {
      io.to(`user:${data.recipient}`).emit('notification', {
        id:      notif._id,
        type:    notif.type,
        title:   notif.title,
        message: notif.message,
        link:    notif.link,
        priority:notif.priority,
        createdAt:notif.createdAt,
      });
    }
    return notif;
  },

  async createBulk(recipients, data) {
    const notifs = recipients.map(r => ({ ...data, recipient: r }));
    return Notification.insertMany(notifs);
  },

  async markRead(notifId, userId) {
    return Notification.findOneAndUpdate(
      { _id: notifId, recipient: userId },
      { isRead: true, readAt: new Date() },
      { new: true }
    );
  },

  async markAllRead(userId) {
    return Notification.updateMany(
      { recipient: userId, isRead: false },
      { isRead: true, readAt: new Date() }
    );
  },

  async getUnreadCount(userId) {
    return Notification.countDocuments({ recipient: userId, isRead: false });
  },

  // ── Event helpers ──────────────────────────────────────────
  async newEnquiry(lead, adminIds) {
    return this.createBulk(adminIds, {
      type:     'new_enquiry',
      title:    'New Enquiry Received',
      message:  `New enquiry from ${lead.customerName} (${lead.companyName || 'Unknown Company'})`,
      link:     `/leads`,
      priority: 'high',
    });
  },

  async leadAssigned(lead, assigneeId, assignerId) {
    return this.create({
      recipient: assigneeId,
      type:      'lead_assigned',
      title:     'Lead Assigned to You',
      message:   `Lead from ${lead.customerName} has been assigned to you`,
      link:      `/leads`,
      priority:  'high',
      createdBy: assignerId,
    });
  },

  async leadConverted(lead, adminIds) {
    return this.createBulk(adminIds, {
      type:    'lead_converted',
      title:   '🎉 Lead Converted!',
      message: `${lead.customerName} has been converted to a customer`,
      link:    `/leads`,
      priority:'medium',
    });
  },

  async reportReady(reportTitle, userId) {
    return this.create({
      recipient: userId,
      type:      'report_generated',
      title:     'Report Ready',
      message:   `${reportTitle} has been generated and is ready for download`,
      link:      '/reports',
      priority:  'low',
    });
  },

  async systemAlert(message, adminIds, priority = 'high') {
    return this.createBulk(adminIds, {
      type:    'system_alert',
      title:   'System Alert',
      message,
      priority,
    });
  },
};

module.exports = NotificationService;
