import type { RequestHandler } from "express";
import { getIdentity } from "../../shared/auth.js";
import { sendData } from "../../shared/http.js";
import {
  createOrder,
  getOrderForParticipant,
  listAllOrders,
  listMyOrders,
  respondToOrder,
} from "./service.js";
import {
  parseCreateOrder,
  parseOrderId,
  parseOrderListQuery,
  parseSellerResponse,
} from "./validation.js";

export const create: RequestHandler = async (req, res) => {
  const identity = getIdentity(res);
  sendData(
    res,
    await createOrder(parseCreateOrder(req.body).productId, identity.userId),
    201,
  );
};

export const listMine: RequestHandler = async (req, res) => {
  const identity = getIdentity(res);
  sendData(
    res,
    await listMyOrders(identity.userId, parseOrderListQuery(req.query)),
  );
};

export const getOne: RequestHandler = async (req, res) => {
  const identity = getIdentity(res);
  sendData(
    res,
    await getOrderForParticipant(
      parseOrderId(
        typeof req.params.id === "string" ? req.params.id : undefined,
      ),
      identity.userId,
    ),
  );
};

export const sellerResponse: RequestHandler = async (req, res) => {
  const identity = getIdentity(res);
  sendData(
    res,
    await respondToOrder(
      parseOrderId(
        typeof req.params.id === "string" ? req.params.id : undefined,
      ),
      identity.userId,
      parseSellerResponse(req.body),
    ),
  );
};

export const listAdmin: RequestHandler = async (req, res) => {
  sendData(res, await listAllOrders(parseOrderListQuery(req.query)));
};
