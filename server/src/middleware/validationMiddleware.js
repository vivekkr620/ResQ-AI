export function validateBody(requiredFields = []) {
  return (req, res, next) => {
    const missing = requiredFields.filter((f) => req.body?.[f] === undefined || req.body?.[f] === null || req.body?.[f] === "");
    if (missing.length) {
      res.status(400);
      return next(new Error(`Missing required fields: ${missing.join(", ")}`));
    }
    next();
  };
}

export function validateLatLng(req, res, next) {
  const { latitude, longitude } = req.body || {};
  const lat = Number(latitude);
  const lng = Number(longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    res.status(400);
    return next(new Error("Invalid latitude/longitude"));
  }
  req.body.latitude = lat;
  req.body.longitude = lng;
  next();
}

