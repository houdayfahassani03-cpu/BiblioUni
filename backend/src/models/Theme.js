import mongoose from "mongoose";

const themeSchema = new mongoose.Schema({
    nom: {
        type: String,
        required: true,
        trim: true
    }
}, {
    collection: "themes",
    versionKey: false
});

export default mongoose.model("Theme", themeSchema);