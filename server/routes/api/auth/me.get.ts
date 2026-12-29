import { defineHandler } from "nitro";
import { currentUser } from "../../../utils/session";

export default defineHandler((event) => currentUser(event));
