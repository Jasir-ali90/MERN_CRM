const mongoose = require("mongoose");

const companySchema = new mongoose.Schema({

    name: {
        type: String,
        required: true,
    },
    
    industry: String,

    website: String,

    address: String,

    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
    },

    isArchive: {
        type: Boolean,
        default: false,
    },


}, {
    timestamps: true,
});

module.exports = mongoose.model("Company", companySchema);